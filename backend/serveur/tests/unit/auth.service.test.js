/**
 * Tests unitaires du service d'authentification.
 * La base de données est simulée (mock) : aucun PostgreSQL requis.
 */
import { jest, describe, test, expect, beforeAll, beforeEach } from '@jest/globals';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';

const query = jest.fn();
jest.unstable_mockModule('../../src/config/db.js', () => ({
  pool: { query },
}));

const { loginUser, logoutUser } = await import('../../src/services/auth.service.js');

let passwordHash;
const fakeUser = () => ({
  id: 7,
  first_name: 'Eric',
  last_name: 'Tremblay',
  badge_number: 'SM-002',
  password_hash: passwordHash,
  role: 'superviseur',
  grade: 'lieutenant',
  session_version: 2,
});

beforeAll(async () => {
  passwordHash = await bcrypt.hash('bonMotDePasse', 10);
});

beforeEach(() => {
  query.mockReset();
});

describe('loginUser', () => {
  test('cherche uniquement un agent actif par son matricule', async () => {
    query.mockResolvedValue({ rows: [fakeUser()] });

    await loginUser('SM-002', 'bonMotDePasse');

    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/FROM app_user/);
    expect(sql).toMatch(/is_active = true/);
    expect(params).toEqual(['SM-002']);
  });

  test('lève INVALID_CREDENTIALS si le matricule est inconnu', async () => {
    query.mockResolvedValue({ rows: [] });
    const compareSpy = jest.spyOn(bcrypt, 'compare');

    try {
      await expect(loginUser('XX-999', 'peu importe')).rejects.toThrow('INVALID_CREDENTIALS');
      expect(compareSpy).toHaveBeenCalledTimes(1);
      expect(compareSpy.mock.calls[0][1]).toMatch(/^\$2[aby]\$10\$/);
    } finally {
      compareSpy.mockRestore();
    }
  });

  test('lève INVALID_CREDENTIALS si le mot de passe est incorrect', async () => {
    query.mockResolvedValue({ rows: [fakeUser()] });

    await expect(loginUser('SM-002', 'mauvais')).rejects.toThrow('INVALID_CREDENTIALS');
  });

  test('retourne un jeton JWT valide avec les infos de l\'agent', async () => {
    query.mockResolvedValue({ rows: [fakeUser()] });

    const result = await loginUser('SM-002', 'bonMotDePasse');

    expect(result.message).toBe('Connexion réussie');
    const payload = jwt.verify(result.token, 'test-secret');
    expect(payload).toMatchObject({
      id: 7,
      badge_number: 'SM-002',
      role: 'superviseur',
      grade: 'lieutenant',
      session_version: 2,
    });
    // Le jeton expire après 8 heures
    expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
  });

  test('ne renvoie jamais le hash du mot de passe', async () => {
    query.mockResolvedValue({ rows: [fakeUser()] });

    const result = await loginUser('SM-002', 'bonMotDePasse');

    expect(result.user).toEqual({
      id: 7,
      first_name: 'Eric',
      last_name: 'Tremblay',
      badge_number: 'SM-002',
      role: 'superviseur',
      grade: 'lieutenant',
      avatar_url: null,
<<<<<<< HEAD
=======
      totp_active: false,
>>>>>>> 1770934527a33a2e8cb7113b956426b615134b65
    });
    expect(result.user).not.toHaveProperty('password_hash');
    expect(jwt.decode(result.token)).not.toHaveProperty('password_hash');
  });

  test('propage les erreurs de la base de données', async () => {
    query.mockRejectedValue(new Error('connexion perdue'));

    await expect(loginUser('SM-002', 'bonMotDePasse')).rejects.toThrow('connexion perdue');
  });
});

describe('logoutUser', () => {
  test('révoque les sessions de l’agent et retourne un message de déconnexion', async () => {
    const result = await logoutUser(7);

    expect(query).toHaveBeenCalledWith(
      'UPDATE app_user SET session_version = session_version + 1 WHERE id = $1',
      [7]
    );
    expect(result.message).toBe('Déconnexion réussie.');
  });
});
