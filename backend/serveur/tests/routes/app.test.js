/**
 * Tests de l'application Express (app.js) : accueil, Swagger, 404, erreurs.
 * La base de données est simulée : aucun PostgreSQL requis.
 */
import { jest, describe, test, expect } from '@jest/globals';
import request from 'supertest';

jest.unstable_mockModule('../../src/config/db.js', () => ({
  pool: { query: jest.fn() },
  initializeDatabase: jest.fn(),
  closeDatabase: jest.fn(),
  withTransaction: jest.fn(),
}));

jest.unstable_mockModule('../../src/utils/account-status.js', () => ({
  isAccountActive: jest.fn(async () => true),
  getAccountAuthInfo: jest.fn(async (id) => ({
    id, badge_number: 'PL-003', role: 'policier', grade: 'sergent_autres_fonctions', is_active: true,
  })),
  publishAccountDeactivated: jest.fn(),
  listenForAccountDeactivations: jest.fn(),
}));

const { default: app } = await import('../../src/app.js');

describe('Application Express', () => {
  test('GET / renvoie le message d\'accueil en JSON', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.headers['x-content-type-options']).toBeUndefined();
    expect(res.headers['x-frame-options']).toBeUndefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.body).toEqual({
      message: 'API CrimeTracker opérationnelle',
      documentation: '/api-docs',
    });
  });

  test('GET /api-docs/ sert l’interface Swagger en développement', async () => {
    const res = await request(app).get('/api-docs/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });

  test('le fichier swagger.json est un document OpenAPI valide', async () => {
    const { readFile } = await import('node:fs/promises');
    const doc = JSON.parse(await readFile(new URL('../../src/swagger.json', import.meta.url), 'utf8'));

    expect(doc.openapi ?? doc.swagger).toBeDefined();
    expect(doc.paths).toBeDefined();
  });

  test('une route inconnue renvoie 404', async () => {
    const res = await request(app).get('/api/nexiste-pas');

    expect(res.status).toBe(404);
  });

<<<<<<< HEAD
=======
  // #97 : avant, Express répondait une page HTML « Cannot GET /api/nimporte »
  test('une route inconnue répond en JSON, en français, sans révéler Express', async () => {
    const res = await request(app).post('/api/nimporte').send({});

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({ message: 'Route introuvable' });
    expect(res.text).not.toMatch(/Cannot|<html|<pre/i);
  });

>>>>>>> 1770934527a33a2e8cb7113b956426b615134b65
  test('un JSON mal formé est intercepté par errorHandler (400)', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"badge_number": ');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
    spy.mockRestore();
  });
});
