import { verifyToken as verifyJwt } from '../utils/jwt.js';
import { tokenFrom } from '../utils/session.js';
import { getAccountAuthInfo } from '../utils/account-status.js';

// Ce qu'un agent au mot de passe temporaire peut encore faire : le changer, lire son profil, se déconnecter.
// Tout le reste répond 403 MOT_DE_PASSE_A_CHANGER, même avec une session ouverte avant la réinitialisation.
const PERMIS_MDP_TEMPORAIRE = new Set(['/api/auth/change-password', '/api/auth/me', '/api/auth/logout']);

export const verifyToken = async (req, res, next) => {
  // En-tête « Bearer TOKEN » ou cookie de session posé au login
  const token = tokenFrom(req.headers);

  if (!token) {
    return res.status(401).json({ message: 'Accès refusé. Aucun jeton fourni.' });
  }

  try {
    const decoded = verifyJwt(token);

    const account = await getAccountAuthInfo(decoded.id);
    if (!account?.is_active) {
      return res.status(401).json({ message: 'Compte désactivé.' });
    }

    const chemin = `${req.baseUrl}${req.path}`.replace(/\/$/, '');
    if (account.mdp_temporaire && !PERMIS_MDP_TEMPORAIRE.has(chemin)) {
      return res.status(403).json({
        message: 'Choisissez un nouveau mot de passe avant de continuer.',
        code: 'MOT_DE_PASSE_A_CHANGER',
      });
    }

    // Attache les informations de l'agent connecté à la requête
    req.user = {
      id: account.id,
      badge_number: account.badge_number,
      role: account.role,
      grade: account.grade,
    };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'NotBeforeError') {
      return res.status(403).json({ message: 'Jeton invalide ou expiré.' });
    }
    return next(error);
  }
};