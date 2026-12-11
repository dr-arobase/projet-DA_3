import { createHmac } from 'node:crypto';
import { pool } from '../config/db.js';
import { assertJwtSecret } from '../utils/jwt.js';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_BADGE_FAILURES = 5;
const MAX_IP_FAILURES = 100;

const READ_ATTEMPTS = `
  SELECT client_key, failed_attempts
  FROM login_rate_limit
  WHERE client_key IN ($1, $2) AND window_start = $3
`;

const RECORD_FAILURE = `
  INSERT INTO login_rate_limit (client_key, window_start, failed_attempts)
  SELECT cle, $2, 1 FROM (SELECT $1 AS cle UNION SELECT $3) AS cles WHERE true
  ON CONFLICT (client_key) DO UPDATE SET
    window_start = EXCLUDED.window_start,
    failed_attempts = CASE
      WHEN login_rate_limit.window_start = EXCLUDED.window_start
        THEN login_rate_limit.failed_attempts + 1
      ELSE 1
    END
`;

export async function limitLoginAttempts(req, res, next) {
  try {
    assertJwtSecret();
    if (typeof req.ip !== 'string' || req.ip.length === 0) {
      throw new Error('Adresse IP client introuvable pour limiter les connexions.');
    }

    const windowStart = Math.floor(Date.now() / WINDOW_MS);
    // Les clés HMAC protègent les données stockées: 5 échecs par matricule, 100 par IP.
    const badgeNumber = typeof req.body?.badge_number === 'string'
      ? req.body.badge_number.trim().normalize('NFKC').toUpperCase()
      : '';
    const keyFor = (dimension, value) => createHmac('sha256', process.env.JWT_SECRET)
      .update(`${dimension}:${value}`)
      .digest('hex');
    const ipKey = keyFor('ip', req.ip);
    // Sans matricule (code à 6 chiffres), seule l'IP compte : sinon tous les agents partageraient un compteur
    const badgeKey = badgeNumber ? keyFor('badge', badgeNumber) : ipKey;

    await pool.query('DELETE FROM login_rate_limit WHERE window_start < $1', [windowStart]);
    const { rows } = await pool.query(READ_ATTEMPTS, [ipKey, badgeKey, windowStart]);
    const attempts = new Map(rows.map(({ client_key, failed_attempts }) => [
      typeof client_key === 'string' ? client_key.trim() : '',
      Number(failed_attempts),
    ]));
    if ((badgeNumber && (attempts.get(badgeKey) ?? 0) >= MAX_BADGE_FAILURES)
      || (attempts.get(ipKey) ?? 0) >= MAX_IP_FAILURES) {
      const retryAfter = Math.max(
        1,
        Math.ceil(((windowStart + 1) * WINDOW_MS - Date.now()) / 1000)
      );
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        message: 'Trop de tentatives de connexion. Réessayez plus tard.',
      });
    }

    req.recordLoginFailure = async () => {
      // Seul le résultat d'identifiants invalides appelle ce compteur; les succès ne consomment rien.
      await pool.query(RECORD_FAILURE, [ipKey, windowStart, badgeKey]);
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
