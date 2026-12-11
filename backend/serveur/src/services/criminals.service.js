import * as criminalModel from '../models/criminal.model.js';
import * as auditLogModel from '../models/auditLog.model.js';
import { emitEvent } from '../sockets/index.js';
import { geocodeOrNull } from './geocoding.service.js';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AVATAR_TYPES, PHOTOS_DIR, PHOTOS_URL, isImage } from '../middleware/upload.middleware.js';
import { estVisible } from '../utils/texte.js';

// Statuts autorisés (alignés sur le type criminal_status du schéma SQL)
export const VALID_STATUSES = ['recherche', 'capture', 'libere'];

const httpError = (statusCode, message, extra = {}) =>
  Object.assign(new Error(message), { statusCode, ...extra });

const notFound = () => httpError(404, 'Dossier non trouvé');

export const MAX_ADDRESS = 255; // criminal.last_known_address VARCHAR(255)

// Adresse facultative : texte nettoyé (null si vide) et sa position. Une adresse introuvable,
// ou un service de localisation en panne, n'empêche pas d'enregistrer : la position reste vide.
async function locate(address) {
  if (address !== undefined && address !== null && typeof address !== 'string') {
    throw httpError(400, "L'adresse doit être un texte");
  }
  const texte = address?.trim() || null;
  if (texte && texte.length > MAX_ADDRESS) {
    throw httpError(400, `L'adresse dépasse ${MAX_ADDRESS} caractères`);
  }
  const position = texte ? await geocodeOrNull(texte) : null;
  return { last_known_address: texte, latitude: position?.latitude ?? null, longitude: position?.longitude ?? null };
}

// Vrai si une adresse a été donnée mais n'a pas pu être placée sur la carte
const notLocated = (c) => Boolean(c.last_known_address) && c.latitude === null;

const checkStatus = (status) => {
  if (!VALID_STATUSES.includes(status)) {
    throw httpError(400, `Statut invalide. Les statuts autorisés sont : ${VALID_STATUSES.join(', ')}`);
  }
};

export const MAX_NAME = 100; // first_name, last_name, nationality : VARCHAR(100)
// description et crimes sont des TEXT : sans limite, 90 000 caractères passaient (#94, C38).
// 10 000 caractères laissent environ quatre pages de texte, bien plus que ce qu'un dossier affiche.
export const MAX_LONG_TEXT = 10000;
export const INITIAL_STATUS = 'recherche';

// Texte facultatif : null si absent, vide ou fait seulement de caractères invisibles (U+200B…);
// 400 si ce n'est pas du texte ou s'il est trop long
function optionalText(value, label, max) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw httpError(400, `Le champ ${label} doit être un texte`);
  const texte = value.trim();
  if (texte.length > max) throw httpError(400, `Le champ ${label} dépasse ${max} caractères`);
  return texte && estVisible(texte) ? texte : null;
}

function requiredText(value, label, max) {
  const texte = optionalText(value, label, max);
  if (!texte) throw httpError(400, 'Le prénom et le nom sont obligatoires');
  return texte;
}

// Date AAAA-MM-JJ qui existe vraiment (pas de 31 février) et qui n'est pas dans le futur
function checkDateOfBirth(value) {
  if (value === undefined || value === null || value === '') return null;
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match ? new Date(Date.UTC(+match[1], +match[2] - 1, +match[3])) : null;
  if (!date || date.toISOString().slice(0, 10) !== value) {
    throw httpError(400, 'La date de naissance est invalide (format AAAA-MM-JJ)');
  }
  if (value > new Date().toISOString().slice(0, 10)) {
    throw httpError(400, 'La date de naissance ne peut pas être dans le futur');
  }
  return value;
}

// Champs communs à la création et à la modification d'un dossier, nettoyés et vérifiés
function checkCriminalFields(data) {
  // La photo s'envoie par PUT /api/criminals/:id/photo : on refuse une adresse d'image fournie à la main
  if (data.photo_url !== undefined && data.photo_url !== null && data.photo_url !== '') {
    throw httpError(400, "Le champ photo_url n'est pas accepté : envoyez la photo par PUT /api/criminals/:id/photo");
  }
  return {
    first_name: requiredText(data.first_name, 'prénom', MAX_NAME),
    last_name: requiredText(data.last_name, 'nom', MAX_NAME),
    nationality: optionalText(data.nationality, 'nationalité', MAX_NAME),
    date_of_birth: checkDateOfBirth(data.date_of_birth),
    description: optionalText(data.description, 'description', MAX_LONG_TEXT),
    crimes: optionalText(data.crimes, 'crimes', MAX_LONG_TEXT),
  };
}

// La version (verrouillage optimiste) est un entier positif : 1, 2, 3...
function checkVersion(version) {
  if (version === undefined || version === null || version === '') {
    throw httpError(400, 'Le champ version est obligatoire');
  }
  const isNumeric = typeof version === 'number' || (typeof version === 'string' && /^\d+$/.test(version));
  const n = Number(version);
  if (!isNumeric || !Number.isInteger(n) || n < 1) {
    throw httpError(400, 'Le champ version doit être un nombre entier positif');
  }
  return n;
}

// archived : la liste des dossiers archivés (#221), réservée aux superviseurs (vérifié par le contrôleur)
export const getAllCriminals = async ({ page = 1, limit = 10, status, search, archived = false } = {}) => {
  if (status) checkStatus(status);
  const offset = (page - 1) * limit;
  search = search?.trim() || undefined;

  const [data, total] = await Promise.all([
    criminalModel.findAll({ limit, offset, status, search, archived }),
    criminalModel.countAll({ status, search, archived })
  ]);

  return { page, limit, total, totalPages: Math.ceil(total / limit), data };
};

export const getCriminalById = async (id) => {
  const criminal = await criminalModel.findById(id);
  if (!criminal) throw notFound();
  return criminal;
};

export const createCriminal = async (data, userId) => {
  const fields = checkCriminalFields(data);
  // Un nouveau dossier commence toujours au statut « recherche »
  if (data.status !== undefined && data.status !== null && data.status !== '' && data.status !== INITIAL_STATUS) {
    checkStatus(data.status);
    throw httpError(400, `Un nouveau dossier commence toujours au statut « ${INITIAL_STATUS} »`);
  }

  const address = await locate(data.last_known_address);
  const created = await criminalModel.create({
    ...fields, ...address, status: INITIAL_STATUS, photo_url: null, added_by: userId
  });
  const criminal = await criminalModel.findById(created.id);
  await auditLogModel.record({
    actor_id: userId,
    action: 'CRIMINAL_CREATED',
    target_type: 'criminal',
    target_id: created.id,
  });

  emitEvent('criminal:added', criminal);
  return { criminal, addressNotLocated: notLocated(criminal) };
};

// Changer la dernière adresse connue (tout agent : un policier peut l'apprendre sur le terrain)
export const updateCriminalAddress = async (id, address, userId) => {
  const located = await locate(address);
  const updated = await criminalModel.setAddress(id, { ...located, updated_by: userId });
  if (!updated) throw notFound();

  const criminal = await criminalModel.findById(id);
  await auditLogModel.record({
    actor_id: userId,
    action: 'CRIMINAL_ADDRESS_CHANGED',
    target_type: 'criminal',
    target_id: criminal.id,
    details: { last_known_address: located.last_known_address },
  });
  emitEvent('criminal:updated', { ...criminal, previous_status: updated.previous_status });
  return { criminal, addressNotLocated: notLocated(criminal) };
};

// Modification complète (#98) : même verrouillage optimiste que le changement de statut.
// photo_url: null (ou "") dans la demande efface la photo; absent, la photo est gardée.
export const updateCriminal = async (id, data, userId) => {
  const fields = checkCriminalFields(data);
  const expectedVersion = checkVersion(data.version);
  const effacer_photo = Object.hasOwn(data, 'photo_url');
  // #187 : seuls les champs présents dans le corps sont modifiés. Le prénom et le nom sont
  // obligatoires (donc toujours présents); un champ facultatif absent garde sa valeur.
  const changes = Object.fromEntries(Object.entries(fields).filter(([champ]) => Object.hasOwn(data, champ)));

  const updated = await criminalModel.update(id, { changes, effacer_photo, updated_by: userId }, expectedVersion);
  if (!updated) {
    const current = await criminalModel.findById(id);
    if (!current) throw notFound();
    throw httpError(409, 'Conflit de version : ce dossier a été modifié entre-temps', { criminal: current });
  }

  const criminal = await criminalModel.findById(id);
  emitEvent('criminal:updated', { ...criminal, previous_status: updated.previous_status });
  return criminal;
};

// Verrouillage optimiste : le client renvoie la version qu'il a affichée.
// Si quelqu'un a modifié le dossier entre-temps, on répond 409 avec l'état courant.
export const updateCriminalStatus = async (id, status, version, userId) => {
  checkStatus(status);
  const expectedVersion = checkVersion(version);

  const updated = await criminalModel.updateStatus(id, status, expectedVersion, userId);
  if (!updated) {
    const current = await criminalModel.findById(id);
    if (!current) throw notFound();
    throw httpError(409, 'Conflit de version : ce dossier a été modifié entre-temps', { criminal: current });
  }

  const criminal = await criminalModel.findById(id);
  await auditLogModel.record({
    actor_id: userId,
    action: 'CRIMINAL_STATUS_CHANGED',
    target_type: 'criminal',
    target_id: criminal.id,
    details: { status },
  });
  emitEvent('criminal:updated', { ...criminal, previous_status: updated.previous_status });
  return criminal;
};

// Retirer un dossier = l'archiver (#221) : il quitte le registre, la carte et les statistiques,
// mais rien n'est effacé, et un superviseur ou la direction peut le réactiver.
export const deleteCriminal = async (id, user) => {
  const removed = await criminalModel.archive(id, user.id);
  if (!removed) throw notFound();

  await auditLogModel.record({
    actor_id: user.id,
    action: 'CRIMINAL_ARCHIVED',
    target_type: 'criminal',
    target_id: removed.id,
    details: { removed_by: user.badge_number }
  });

  emitEvent('criminal:removed', { id: removed.id, status: removed.status });
  return removed;
};

// Réactiver un dossier archivé (#221) : il revient dans le registre, tel qu'il était.
// Les autres agents le voient revenir en direct, comme un dossier ajouté.
export const restoreCriminal = async (id, user) => {
  const restored = await criminalModel.restore(id, user.id);
  if (!restored) throw httpError(404, 'Dossier archivé non trouvé');

  const criminal = await criminalModel.findById(id);
  await auditLogModel.record({
    actor_id: user.id,
    action: 'CRIMINAL_RESTORED',
    target_type: 'criminal',
    target_id: criminal.id,
    details: { restored_by: user.badge_number },
  });
  emitEvent('criminal:added', criminal);
  return criminal;
};

// Supprime l'ancienne photo du disque (basename : on refuse tout chemin qui sortirait du dossier)
async function retirerFichierPhoto(photoUrl) {
  if (!photoUrl?.startsWith(`${PHOTOS_URL}/`)) return;
  await unlink(path.join(PHOTOS_DIR, path.basename(photoUrl))).catch(() => {});
}

// Photo d'un dossier : image brute JPG, PNG ou WebP (2 Mo), type vérifié sur le contenu.
// Tout agent peut l'ajouter ou la changer (comme l'adresse), avec une entrée au journal d'audit.
export const setCriminalPhoto = async (id, contentType, data, user) => {
  if (!isImage(contentType, data)) throw httpError(415, "Le fichier n'est pas une image JPG, PNG ou WebP valide");
  const avant = await criminalModel.findById(id);
  if (!avant) throw notFound();

  const fichier = `dossier-${avant.id}-${Date.now()}.${AVATAR_TYPES[contentType]}`;
  await mkdir(PHOTOS_DIR, { recursive: true });
  await writeFile(path.join(PHOTOS_DIR, fichier), data);
  await criminalModel.setPhoto(avant.id, `${PHOTOS_URL}/${fichier}`, user.id);
  await retirerFichierPhoto(avant.photo_url);

  await auditLogModel.record({
    actor_id: user.id, action: 'CRIMINAL_PHOTO_CHANGED', target_type: 'criminal', target_id: avant.id,
  });
  const criminal = await criminalModel.findById(avant.id);
  emitEvent('criminal:updated', criminal);
  return criminal;
};

// Retirer la photo d'un dossier (superviseur ou direction, vérifié par la route)
export const removeCriminalPhoto = async (id, user) => {
  const avant = await criminalModel.findById(id);
  if (!avant) throw notFound();

  await criminalModel.setPhoto(avant.id, null, user.id);
  await retirerFichierPhoto(avant.photo_url);

  await auditLogModel.record({
    actor_id: user.id, action: 'CRIMINAL_PHOTO_REMOVED', target_type: 'criminal', target_id: avant.id,
  });
  const criminal = await criminalModel.findById(avant.id);
  emitEvent('criminal:updated', criminal);
  return criminal;
};
