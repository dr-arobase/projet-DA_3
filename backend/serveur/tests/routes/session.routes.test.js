/**
 * Tests de la session par cookie httpOnly (utilisée par le frontend) :
 * login -> cookie, routes protégées avec le cookie, /api/auth/me, logout -> cookie effacé.
 * La base de données est simulée : aucun PostgreSQL requis.
 */
import { jest, describe, test, expect, beforeAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';

const query = jest.fn();
let currentSessionVersion = 0;
jest.unstable_mockModule('../../src/config/db.js', () => ({
  pool: { query },
  initializeDatabase: jest.fn(),
  closeDatabase: jest.fn(),
  withTransaction: jest.fn(),
}));

jest.unstable_mockModule('../../src/middleware/login-rate-limit.middleware.js', () => ({
  limitLoginAttempts: (req, res, next) => {
    req.recordLoginFailure = async () => {};
    next();
  },
}));

jest.unstable_mockModule('../../src/utils/account-status.js', () => ({
  isAccountActive: jest.fn(async () => true),
  getAccountAuthInfo: jest.fn(async (id) => ({
    id, badge_number: 'PL-003', role: 'policier', grade: 'sergent_autres_fonctions', is_active: true,
    session_version: currentSessionVersion,
  })),
  publishAccountDeactivated: jest.fn(),
  listenForAccountDeactivations: jest.fn(),
}));

const { default: app } = await import('../../src/app.js');
const {
  readCookie, tokenFrom, COOKIE_NAME, CSRF_COOKIE_NAME,
} = await import('../../src/utils/session.js');
const { createCsrfToken, verifyCsrfToken } = await import('../../src/utils/csrf.js');

let passwordHash;
beforeAll(async () => {
  passwordHash = await bcrypt.hash('secret123', 4);
});

beforeEach(() => {
  query.mockReset();
  currentSessionVersion = 0;
  query.mockImplementation(async (sql) => {
    if (sql.includes('session_version = session_version + 1')) currentSessionVersion += 1;
    return { rows: [] };
  });
});

const agent = (extra = {}) => ({
  id: 3, first_name: 'Chrysler', last_name: 'Jean', badge_number: 'PL-003',
  password_hash: passwordHash, role: 'policier', grade: 'sergent_autres_fonctions', is_active: true, ...extra,
});

const cookieDe = (res) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${COOKIE_NAME}=`));
const csrfCookieDe = (res) => (res.headers['set-cookie'] ?? [])
  .find((c) => c.startsWith(`${CSRF_COOKIE_NAME}=`));

async function seConnecter(body = {}) {
  query.mockResolvedValueOnce({ rows: [agent()] });
  return request(app).post('/api/auth/login').send({ badge_number: 'PL-003', password: 'secret123', ...body });
}

describe('utils/session', () => {
  test('readCookie retrouve la valeur parmi plusieurs cookies', () => {
    expect(readCookie(`a=1; ${COOKIE_NAME}=abc.def; b=2`)).toBe('abc.def');
    expect(readCookie('a=1')).toBeNull();
    expect(readCookie(undefined)).toBeNull();
  });

  test('tokenFrom privilégie l\'en-tête Bearer, sinon le cookie', () => {
    expect(tokenFrom({ authorization: 'Bearer entete', cookie: `${COOKIE_NAME}=cookie` })).toBe('entete');
    expect(tokenFrom({ cookie: `${COOKIE_NAME}=cookie` })).toBe('cookie');
    expect(tokenFrom({})).toBeNull();
  });
});

describe('POST /api/auth/login', () => {
  test('pose un cookie httpOnly SameSite=Lax contenant le jeton', async () => {
    const res = await seConnecter();

    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty('token');
    const cookie = cookieDe(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(new RegExp(`^${COOKIE_NAME}=[^;]+;`));

    const csrfCookie = csrfCookieDe(res);
    const csrfToken = csrfCookie.split(';')[0].slice(CSRF_COOKIE_NAME.length + 1);
    expect(csrfCookie).toMatch(/SameSite=Lax/i);
    expect(csrfCookie).not.toMatch(/HttpOnly/i);
    expect(verifyCsrfToken(csrfToken)).toBe(true);
  });

  test('sans « se souvenir de moi » : cookie de session (pas de date d\'expiration)', async () => {
    const cookie = cookieDe(await seConnecter());

    expect(cookie).not.toMatch(/Max-Age|Expires/i);
  });

  test('avec « se souvenir de moi » : cookie persistant de 8 h', async () => {
    const cookie = cookieDe(await seConnecter({ se_souvenir: true }));

    expect(cookie).toMatch(/Max-Age=28800/);
  });

  test('aucun cookie si les identifiants sont faux', async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const res = await request(app).post('/api/auth/login').send({ badge_number: 'X', password: 'y' });

    expect(res.status).toBe(401);
    expect(cookieDe(res)).toBeUndefined();
  });
});

describe('routes protégées avec le cookie seul', () => {
  test('GET /api/auth/me renvoie le profil sans le mot de passe', async () => {
    const cookie = cookieDe(await seConnecter()).split(';')[0];
    query.mockResolvedValueOnce({ rows: [agent()] });

    const res = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: 3, first_name: 'Chrysler', last_name: 'Jean', badge_number: 'PL-003',
<<<<<<< HEAD
      role: 'policier', grade: 'sergent_autres_fonctions',
=======
      role: 'policier', grade: 'sergent_autres_fonctions', totp_active: false,
>>>>>>> 1770934527a33a2e8cb7113b956426b615134b65
    });
    expect(res.body.user).not.toHaveProperty('password_hash');
  });

  test('GET /api/auth/me : 401 si le compte a été désactivé depuis la connexion', async () => {
    const token = jwt.sign({ id: 3, role: 'policier' }, 'test-secret');
    query.mockResolvedValueOnce({ rows: [agent({ is_active: false })] });

    const res = await request(app).get('/api/auth/me').set('Cookie', `${COOKIE_NAME}=${token}`);

    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me : 401 sans cookie ni jeton', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
  });

  test('GET /api/criminals fonctionne avec le cookie', async () => {
    const token = jwt.sign({ id: 3, role: 'policier' }, 'test-secret');
    query.mockImplementation(async (sql) =>
      sql.includes('COUNT(*)') ? { rows: [{ count: '0' }] } : { rows: [] });

    const res = await request(app).get('/api/criminals').set('Cookie', `${COOKIE_NAME}=${token}`);

    expect(res.status).toBe(200);
  });

  test('un cookie falsifié est refusé (401)', async () => {
    const forged = jwt.sign({ id: 1, role: 'direction' }, 'autre-cle');

    const res = await request(app).get('/api/audit-logs').set('Cookie', `${COOKIE_NAME}=${forged}`);

    expect(res.status).toBe(401);
  });

  test('un cookie mal formé est refusé (401)', async () => {
    const res = await request(app).get('/api/auth/me')
      .set('Cookie', `${COOKIE_NAME}=%E0%A4%A`);

    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/logout', () => {
  test('un cookie copié avant la déconnexion reçoit 401 après', async () => {
    const token = jwt.sign({ id: 3, session_version: 0 }, 'test-secret');
    const csrfToken = createCsrfToken();
    const cookie = `${COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`;

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken);
    const oldSession = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(logout.status).toBe(200);
    expect(oldSession.status).toBe(401);
  });

  test('efface le cookie de session', async () => {
    const token = jwt.sign({ id: 3, role: 'policier' }, 'test-secret');
    const csrfToken = createCsrfToken();

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `${COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`)
      .set('X-CSRF-Token', csrfToken);

    expect(res.status).toBe(200);
    expect(cookieDe(res)).toMatch(new RegExp(`^${COOKIE_NAME}=;`));
    expect(cookieDe(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(csrfCookieDe(res)).toMatch(new RegExp(`^${CSRF_COOKIE_NAME}=;`));
  });

  test('refuse la déconnexion par cookie sans jeton CSRF', async () => {
    const token = jwt.sign({ id: 3, role: 'policier' }, 'test-secret');

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `${COOKIE_NAME}=${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ message: 'Jeton CSRF manquant ou invalide.' });
  });

  test('conserve la déconnexion par Bearer sans jeton CSRF', async () => {
    const token = jwt.sign({ id: 3, role: 'policier' }, 'test-secret');

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .set('Cookie', `${COOKIE_NAME}=${token}`);

    expect(res.status).toBe(200);
  });
});

describe('POST /api/auth/change-password', () => {
  test('un cookie copié avant le changement de mot de passe reçoit 401 après', async () => {
    const token = jwt.sign({ id: 3, session_version: 0 }, 'test-secret');
    const csrfToken = createCsrfToken();
    const cookie = `${COOKIE_NAME}=${token}; ${CSRF_COOKIE_NAME}=${csrfToken}`;
    query.mockResolvedValueOnce({ rows: [{ password_hash: passwordHash }] });

    const changed = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ old_password: 'secret123', new_password: 'nouveau123' });
    const oldSession = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(changed.status).toBe(200);
    expect(oldSession.status).toBe(401);
  });
});
