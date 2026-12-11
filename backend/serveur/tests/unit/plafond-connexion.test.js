import { describe, test, expect } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { plafondConnexion } from '../../src/middleware/plafond-connexion.middleware.js';

describe('plafond de requêtes de connexion par IP', () => {
  test('la 121e requête de la minute est refusée, une autre adresse passe encore', async () => {
    const app = express();
    app.set('trust proxy', 1);
    app.post('/login', plafondConnexion, (req, res) => res.json({ ok: true }));
    const envoyer = (ip) => request(app).post('/login').set('X-Forwarded-For', ip);

    for (let i = 0; i < 120; i += 1) expect((await envoyer('198.51.100.30')).status).toBe(200);
    const refus = await envoyer('198.51.100.30');
    expect(refus.status).toBe(429);
    expect(refus.body.message).toMatch(/Trop de tentatives/);
    expect((await envoyer('198.51.100.31')).status).toBe(200);
  });
});
