/**
 * Tests unitaires : utilitaire JWT et middleware de rôles (RBAC).
 */
import { jest, describe, test, expect, afterEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { assertJwtSecret, signToken, verifyToken } from '../../src/utils/jwt.js';
import { requireRole } from '../../src/middleware/rbac.middleware.js';

describe('utils/jwt', () => {
  const saved = process.env.JWT_SECRET;
  afterEach(() => {
    if (saved === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = saved;
  });

  test('refuse une clé absente ou vide', () => {
    delete process.env.JWT_SECRET;
    expect(() => assertJwtSecret()).toThrow('JWT_SECRET doit être définie');
    expect(() => signToken({ id: 1 })).toThrow('JWT_SECRET doit être définie');
    expect(() => verifyToken('jeton-invalide')).toThrow('JWT_SECRET doit être définie');

    process.env.JWT_SECRET = '   ';
    expect(() => assertJwtSecret()).toThrow('JWT_SECRET doit être définie');
  });

  test('signe avec JWT_SECRET et expire après 8 h', () => {
    process.env.JWT_SECRET = 'test-secret';
    const token = signToken({ id: 1, role: 'policier' });

    const payload = jwt.verify(token, 'test-secret');
    expect(payload).toMatchObject({ id: 1, role: 'policier' });
    expect(payload.exp - payload.iat).toBe(8 * 60 * 60);
  });

  test('verifyToken relit un jeton signé par signToken', () => {
    process.env.JWT_SECRET = 'test-secret';

    expect(verifyToken(signToken({ id: 2 }))).toMatchObject({ id: 2 });
  });

  test('verifyToken rejette un jeton signé avec une autre clé', () => {
    process.env.JWT_SECRET = 'test-secret';
    const forged = jwt.sign({ id: 1 }, 'autre-cle');

    expect(() => verifyToken(forged)).toThrow();
  });

  test('verifyToken rejette un jeton sans algorithme de signature', () => {
    process.env.JWT_SECRET = 'test-secret';
    const unsigned = jwt.sign({ id: 1 }, '', { algorithm: 'none' });

    expect(() => verifyToken(unsigned)).toThrow();
  });
});

describe('requireRole', () => {
  const run = (minRole, role) => {
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    requireRole(minRole)({ user: role ? { role } : undefined }, res, next);
    return { res, next };
  };

  test.each([
    ['policier', 'policier'],
    ['superviseur', 'superviseur'],
    ['superviseur', 'direction'],
    ['direction', 'direction'],
  ])('requireRole(%s) laisse passer %s', (minRole, role) => {
    const { res, next } = run(minRole, role);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test.each([
    ['superviseur', 'policier'],
    ['direction', 'superviseur'],
    ['policier', 'inconnu'],
    ['policier', undefined],
  ])('requireRole(%s) refuse %s (403)', (minRole, role) => {
    const { res, next } = run(minRole, role);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
