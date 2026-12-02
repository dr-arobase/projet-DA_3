import * as criminalService from '../services/criminals.service.js';
import { readPagination } from '../utils/pagination.js';
import { aAuMoins } from '../middleware/rbac.middleware.js';

// Les erreurs métier du service portent un statusCode (400, 404, 409) ;
// toute autre erreur est une panne serveur.
const ADDRESS_WARNING = "L'adresse est enregistrée, mais elle n'a pas pu être placée sur la carte. Précisez la ville ou le code postal.";

const handleError = (res, error, context) => {
  if (error.statusCode) {
    const body = { message: error.message };
    if (error.criminal) body.criminal = error.criminal;
    return res.status(error.statusCode).json(body);
  }
  console.error(`Erreur lors ${context}:`, error);
  return res.status(500).json({ message: 'Erreur serveur' });
};

export const getAll = async (req, res) => {
  try {
    const { page, limit } = readPagination(req.query, 10);
    const search = typeof req.query.q === 'string' ? req.query.q : undefined;
    // ?archived=true : les dossiers archivés, pour les superviseurs et la direction (#221)
    const archived = req.query.archived;
    if (archived !== undefined && archived !== 'true' && archived !== 'false') {
      return res.status(400).json({ message: 'Filtre archived invalide : true ou false' });
    }
    if (archived === 'true' && !aAuMoins(req.user, 'superviseur')) {
      return res.status(403).json({ message: 'Les dossiers archivés sont réservés aux superviseurs et à la direction' });
    }
    const result = await criminalService.getAllCriminals({
      page, limit, status: req.query.status, search, archived: archived === 'true',
    });
    return res.json(result);
  } catch (error) {
    return handleError(res, error, 'de la récupération des dossiers');
  }
};

export const getById = async (req, res) => {
  try {
    const criminal = await criminalService.getCriminalById(req.params.id);
    return res.json(criminal);
  } catch (error) {
    return handleError(res, error, 'de la récupération du dossier');
  }
};

export const create = async (req, res) => {
  try {
    const { criminal, addressNotLocated } = await criminalService.createCriminal(req.body, req.user.id);
    return res.status(201).json({
      message: 'Dossier créé avec succès',
      criminal,
      ...(addressNotLocated && { warning: ADDRESS_WARNING }),
    });
  } catch (error) {
    return handleError(res, error, 'de la création du dossier');
  }
};

export const update = async (req, res) => {
  try {
    const criminal = await criminalService.updateCriminal(req.params.id, req.body, req.user.id);
    return res.json({ message: 'Dossier mis à jour avec succès', criminal });
  } catch (error) {
    return handleError(res, error, 'de la mise à jour du dossier');
  }
};

// PATCH /api/criminals/:id/address { last_known_address } (vide pour effacer)
export const updateAddress = async (req, res) => {
  try {
    const { criminal, addressNotLocated } = await criminalService.updateCriminalAddress(
      req.params.id, req.body.last_known_address, req.user.id
    );
    return res.json({
      message: 'Adresse mise à jour',
      criminal,
      ...(addressNotLocated && { warning: ADDRESS_WARNING }),
    });
  } catch (error) {
    return handleError(res, error, "du changement d'adresse");
  }
};

export const updateStatus = async (req, res) => {
  const { status, version } = req.body;
  if (!status) {
    return res.status(400).json({ message: 'Le paramètre status est requis' });
  }

  try {
    const criminal = await criminalService.updateCriminalStatus(req.params.id, status, version, req.user.id);
    return res.json({ message: 'Statut mis à jour avec succès', criminal });
  } catch (error) {
    return handleError(res, error, 'du changement de statut');
  }
};

// PUT /api/criminals/:id/photo : image brute (JPG, PNG ou WebP, 2 Mo), tout agent connecté
export const updatePhoto = async (req, res) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(415).json({ message: 'Envoyez une image JPG, PNG ou WebP' });
  }
  try {
    const criminal = await criminalService.setCriminalPhoto(req.params.id, req.get('Content-Type'), req.body, req.user);
    return res.json({ message: 'Photo du dossier mise à jour', criminal });
  } catch (error) {
    return handleError(res, error, 'du changement de la photo du dossier');
  }
};

// DELETE /api/criminals/:id/photo : superviseur ou direction
export const removePhoto = async (req, res) => {
  try {
    const criminal = await criminalService.removeCriminalPhoto(req.params.id, req.user);
    return res.json({ message: 'Photo du dossier retirée', criminal });
  } catch (error) {
    return handleError(res, error, 'du retrait de la photo du dossier');
  }
};

export const remove = async (req, res) => {
  try {
    const removed = await criminalService.deleteCriminal(req.params.id, req.user);
    return res.json({ message: 'Dossier archivé : il peut être réactivé depuis les archives', id: removed.id });
  } catch (error) {
    return handleError(res, error, 'du retrait du dossier');
  }
};

// POST /api/criminals/:id/restore : réactiver un dossier archivé (superviseur ou direction)
export const restore = async (req, res) => {
  try {
    const criminal = await criminalService.restoreCriminal(req.params.id, req.user);
    return res.json({ message: 'Dossier réactivé', criminal });
  } catch (error) {
    return handleError(res, error, 'de la réactivation du dossier');
  }
};
