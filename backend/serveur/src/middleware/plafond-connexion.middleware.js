import { rateLimit } from 'express-rate-limit';

// Plafond de requêtes par IP, réussies ou non : freine une rafale avant la base et bcrypt.
// Large exprès : toute une classe ou un poste partage la même adresse. Les échecs, eux, sont comptés par login-rate-limit.middleware.js.
export const plafondConnexion = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de tentatives de connexion. Réessayez plus tard.' },
});
