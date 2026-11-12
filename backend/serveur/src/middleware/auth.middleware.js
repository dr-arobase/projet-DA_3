import { verifyToken as verifyJwt } from '../utils/jwt.js';
import { tokenFrom } from '../utils/session.js';
import { getAccountAuthInfo } from '../utils/account-status.js';

export const verifyToken = async (req, res, next) => {
  // En-tête « Bearer TOKEN » ou cookie de session posé au login
  try {
    const token = tokenFrom(req.headers);
    if (!token) {
      return res.status(401).json({ message: 'Accès refusé. Aucun jeton fourni.' });
    }

    const decoded = verifyJwt(token);

    const account = await getAccountAuthInfo(decoded.id);
    if (!account?.is_active) {
      return res.status(401).json({ message: 'Compte désactivé.' });
    }
    // Une déconnexion ou un changement de mot de passe invalide les anciens jetons.
    if (Number(decoded.session_version ?? 0) !== Number(account.session_version ?? 0)) {
      return res.status(401).json({ message: 'Session révoquée.' });
    }

    // Attache les informations de l'agent connecté à la requête
    req.user = {
      id: account.id,
      badge_number: account.badge_number,
      role: account.role,
      grade: account.grade,
      session_version: account.session_version,
    };
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'NotBeforeError') {
      return res.status(401).json({ message: 'Jeton invalide ou expiré.' });
    }
    return next(error);
  }
};