// Appel générique vers le backend. La session est un cookie httpOnly posé par le serveur :
// le navigateur l'envoie tout seul (même origine grâce au proxy Vite), on ne manipule aucun jeton.
// body : un objet (envoyé en JSON) ou un fichier (envoyé tel quel, avec son type MIME).
import { API_URL, urlApi } from './config.js';
const CSRF_COOKIE_NAME = 'crimetracker_csrf';
const METHODES_SANS_EFFET = new Set(['GET', 'HEAD', 'OPTIONS']);

function jetonCsrf() {
  if (typeof document === 'undefined') return null;
  const cookie = document.cookie
    .split(';')
    .map((partie) => partie.trim())
    .find((partie) => partie.startsWith(`${CSRF_COOKIE_NAME}=`));
  return cookie ? decodeURIComponent(cookie.slice(CSRF_COOKIE_NAME.length + 1)) : null;
}

export async function requete(chemin, { method = 'GET', body } = {}) {
  const fichier = body instanceof Blob;
  const headers = {};
  if (body) headers['Content-Type'] = fichier ? body.type : 'application/json';
  if (!METHODES_SANS_EFFET.has(method.toUpperCase())) {
    const token = jetonCsrf();
    if (token) headers['X-CSRF-Token'] = token;
  }

  let reponse;
  try {
    reponse = await fetch(urlApi(chemin), {
      method,
      // API sur un autre site (GitHub Pages) : le cookie de session doit l'accompagner
      credentials: API_URL ? 'include' : 'same-origin',
      headers: Object.keys(headers).length ? headers : undefined,
      body: body ? (fichier ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error('Serveur injoignable. Vérifiez que le backend est démarré.');
  }

  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) {
    if ((reponse.status === 401 || (reponse.status === 403 && donnees.message === 'Jeton invalide ou expiré.'))
      && !chemin.startsWith('/api/auth/login')
      && !chemin.startsWith('/api/auth/github')) {
      window.location.assign('/connexion');
    }
    // Mot de passe temporaire (réinitialisé par un superviseur) : l'interface montre l'écran pour en choisir un
    if (reponse.status === 403 && donnees.code === 'MOT_DE_PASSE_A_CHANGER') {
      window.dispatchEvent(new Event('crimetracker:mot-de-passe-a-changer'));
    }
    // Réponse vide en 5xx : en développement, le proxy Vite renvoie 500 quand le backend est arrêté
    const parDefaut = reponse.status >= 500
      ? 'Erreur serveur. Vérifiez que le backend est démarré.'
      : `Erreur ${reponse.status}`;
    const erreur = new Error(donnees.message || parDefaut);
    erreur.status = reponse.status;
    erreur.donnees = donnees; // ex. 409 : le dossier tel qu'il est maintenant en base
    throw erreur;
  }
  return donnees;
}

export const connexion = (badge_number, password, se_souvenir = false) =>
  requete('/api/auth/login', { method: 'POST', body: { badge_number, password, se_souvenir } });

// Deuxième étape de la connexion, quand la double authentification est active
export const verifierCodeConnexion = (code) =>
  requete('/api/auth/login/code', { method: 'POST', body: { code } });

// Double authentification de l'agent connecté
export const preparerDeuxFacteurs = () => requete('/api/auth/2fa/preparer', { method: 'POST' });
export const activerDeuxFacteurs = (code) => requete('/api/auth/2fa/activer', { method: 'POST', body: { code } });
export const desactiverDeuxFacteurs = (mot_de_passe, code) =>
  requete('/api/auth/2fa/desactiver', { method: 'POST', body: { mot_de_passe, code } });
// Direction : un agent a perdu son téléphone
export const reinitialiserDeuxFacteurs = (id) => requete(`/api/users/${id}/2fa/reinitialiser`, { method: 'POST' });

export const deconnexion = () => requete('/api/auth/logout', { method: 'POST' });

export const moi = () => requete('/api/auth/me');

// Mot de passe oublié : la direction (tout compte) ou un superviseur (policiers) donne un mot de passe temporaire
export const reinitialiserMotDePasse = (id) =>
  requete(`/api/users/${id}/password/reinitialiser`, { method: 'POST' });

export const changerMotDePasse = (old_password, new_password) =>
  requete('/api/auth/change-password', { method: 'POST', body: { old_password, new_password } });

export const envoyerPhoto = (fichier) => requete('/api/auth/avatar', { method: 'PUT', body: fichier });

export const supprimerPhoto = () => requete('/api/auth/avatar', { method: 'DELETE' });

// Registre et alertes (le cookie de session suffit à s'authentifier)
const qs = (params) => new URLSearchParams(
  Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
).toString();

export const listerCriminels = (params = {}) => requete(`/api/criminals?${qs(params)}`);

export const lireCriminel = (id) => requete(`/api/criminals/${id}`);

// Statistiques du registre en un appel (M35) : periode = '7', '30' ou 'tout'
export const statistiques = (periode = '30') => requete(`/api/stats?periode=${encodeURIComponent(periode)}`);

// Réactiver un dossier archivé (#221) : superviseur ou direction
export const reactiverCriminel = (id) => requete(`/api/criminals/${id}/restore`, { method: 'POST' });

export const creerCriminel = (dossier) => requete('/api/criminals', { method: 'POST', body: dossier });

// version : celle du dossier affiché ; le serveur répond 409 si quelqu'un l'a modifié entre-temps
export const changerStatut = (id, status, version) =>
  requete(`/api/criminals/${id}/status`, { method: 'PATCH', body: { status, version } });

// Modification complète (superviseur, direction) : mêmes règles de version (409 si périmée, #98).
// Seuls les champs envoyés sont modifiés (#187).
export const modifierCriminel = (id, champs, version) =>
  requete(`/api/criminals/${id}`, { method: 'PUT', body: { ...champs, version } });

// Photo du dossier : image brute JPG, PNG ou WebP (2 Mo). La retirer : superviseur ou direction
export const envoyerPhotoDossier = (id, fichier) => requete(`/api/criminals/${id}/photo`, { method: 'PUT', body: fichier });

export const supprimerPhotoDossier = (id) => requete(`/api/criminals/${id}/photo`, { method: 'DELETE' });

export const retirerCriminel = (id) => requete(`/api/criminals/${id}`, { method: 'DELETE' });

// Dernière adresse connue (vide pour l'effacer); le serveur la place sur la carte s'il la trouve
export const changerAdresse = (id, last_known_address) =>
  requete(`/api/criminals/${id}/address`, { method: 'PATCH', body: { last_known_address } });

// Position d'une adresse écrite (géocodage par le serveur) : { latitude, longitude, display_name }
// Serveurs ICE des appels : STUN, plus le relais TURN s'il est configuré sur le serveur
export const serveursIce = () => requete('/api/turn');

export const localiser = (adresse) => requete(`/api/geocode?${qs({ q: adresse })}`);

export const listerAlertes = (params = {}) => requete(`/api/alerts?${qs(params)}`);

// severity : 'urgent' (alerte, tout agent) ou 'info' (communiqué, superviseur et direction, #202)
export const diffuserAlerte = (message, severity, criminal_id) =>
  requete('/api/alerts', { method: 'POST', body: { message, severity, criminal_id } });

// Modifier, retirer (archiver) et remettre une diffusion : son auteur ou la direction (#220).
// Les diffusions retirées : listerAlertes({ archived: true }).
export const modifierAlerte = (id, message) =>
  requete(`/api/alerts/${id}`, { method: 'PATCH', body: { message } });

export const retirerAlerte = (id) => requete(`/api/alerts/${id}/archive`, { method: 'POST' });

export const remettreAlerte = (id) => requete(`/api/alerts/${id}/restore`, { method: 'POST' });

// Comptes des agents : superviseur ou direction (promouvoir : direction seulement)
export const listerUtilisateurs = () => requete('/api/users');

export const creerUtilisateur = (agent) => requete('/api/users', { method: 'POST', body: agent });

export const desactiverUtilisateur = (id) => requete(`/api/users/${id}/deactivate`, { method: 'PATCH' });

export const reactiverUtilisateur = (id) => requete(`/api/users/${id}/reactivate`, { method: 'PATCH' });

export const promouvoirUtilisateur = (id, role, grade) =>
  requete(`/api/users/${id}/promote`, { method: 'PATCH', body: { role, grade } });

// Signalements terrain (carte) : latitude et longitude facultatives
export const listerSignalementsRecents = (params = {}) => requete(`/api/sightings/recent?${qs(params)}`);
export const listerSignalementsDossier = (criminalId) => requete(`/api/sightings?criminal_id=${criminalId}`);

export const signaler = (signalement) => requete('/api/sightings', { method: 'POST', body: signalement });

// Messagerie privée
export const listerContacts = () => requete('/api/messages/contacts');

// Nombre de messages non lus (privés et de groupe) : { total }
export const compterNonLus = () => requete('/api/messages/unread');

// Son propre message (privé ou de groupe) : modifiable 15 minutes, supprimable
export const modifierMessage = (messageId, body) =>
  requete(`/api/messages/${messageId}`, { method: 'PATCH', body: { body } });

export const supprimerMessage = (messageId) => requete(`/api/messages/${messageId}`, { method: 'DELETE' });

// Réagir à un message avec une emoji (la même une 2e fois la retire) : { data: { id, reactions } }
export const reagirMessage = (messageId, emoji) =>
  requete(`/api/messages/${messageId}/reactions`, { method: 'POST', body: { emoji } });

// Fichier, image, GIF ou message vocal, envoyé brut à un agent ou à un groupe (10 Mo au plus)
export const envoyerFichier = ({ agentId, groupeId, fichier, nom }) => {
  const params = new URLSearchParams(agentId ? { recipient_id: agentId } : { group_id: groupeId });
  if (nom) params.set('name', nom);
  return requete(`/api/messages/attachments?${params}`, { method: 'POST', body: fichier });
};

// Adresse d'une pièce jointe (le serveur vérifie que l'agent est dans la conversation)
export const urlPieceJointe = (messageId) => urlApi(`/api/messages/${messageId}/attachment`);

export const lireConversation = (agentId) => requete(`/api/messages/${agentId}`);

export const envoyerMessage = (recipient_id, body) =>
  requete('/api/messages', { method: 'POST', body: { recipient_id, body } });

// Groupes de la messagerie
export const listerGroupes = (params = {}) => requete(`/api/messages/groups?${qs(params)}`);

export const archiverGroupe = (id) => requete(`/api/messages/groups/${id}/archive`, { method: 'POST' });
export const reactiverGroupe = (id) => requete(`/api/messages/groups/${id}/restore`, { method: 'POST' });

export const creerGroupe = (name, member_ids) =>
  requete('/api/messages/groups', { method: 'POST', body: { name, member_ids } });

export const lireGroupe = (groupeId) => requete(`/api/messages/groups/${groupeId}`);

export const envoyerAuGroupe = (groupeId, body) =>
  requete(`/api/messages/groups/${groupeId}/messages`, { method: 'POST', body: { body } });

export const ajouterMembres = (groupeId, member_ids) =>
  requete(`/api/messages/groups/${groupeId}/members`, { method: 'POST', body: { member_ids } });

// Retirer un membre (créateur), ou se retirer soi-même pour quitter le groupe
// Photo du groupe (créateur seulement) : image brute JPG, PNG ou WebP, 2 Mo au plus
export const envoyerPhotoGroupe = (groupeId, fichier) =>
  requete(`/api/messages/groups/${groupeId}/avatar`, { method: 'PUT', body: fichier });

export const supprimerPhotoGroupe = (groupeId) =>
  requete(`/api/messages/groups/${groupeId}/avatar`, { method: 'DELETE' });

export const retirerMembre = (groupeId, agentId) =>
  requete(`/api/messages/groups/${groupeId}/members/${agentId}`, { method: 'DELETE' });
