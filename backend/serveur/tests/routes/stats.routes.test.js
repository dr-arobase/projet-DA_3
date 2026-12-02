/**
 * GET /api/stats (M35) : toutes les statistiques en un appel, calculées en SQL.
 * La base est simulée; le SQL réel est essayé par tests/integration/postgres.test.js.
 */
import { jest, describe, test, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';

const query = jest.fn();
jest.unstable_mockModule('../../src/config/db.js', () => ({
  pool: { query },
  initializeDatabase: jest.fn(),
  closeDatabase: jest.fn(),
  withTransaction: jest.fn(),
}));
jest.unstable_mockModule('../../src/sockets/index.js', () => ({
  default: jest.fn(), emitEvent: jest.fn(), emitToUsers: jest.fn(), disconnectUser: jest.fn(),
}));
jest.unstable_mockModule('../../src/utils/account-status.js', () => ({
  getAccountAuthInfo: jest.fn(async (id) => ({ id, badge_number: 'PL-003', role: 'policier', grade: 'sergent_autres_fonctions', is_active: true })),
  publishAccountDeactivated: jest.fn(),
  listenForAccountDeactivations: jest.fn(),
}));

const { default: app } = await import('../../src/app.js');
const bearer = `Bearer ${jwt.sign({ id: 3, badge_number: 'PL-003', role: 'policier' }, 'test-secret')}`;

// Réponses dans l'ordre des requêtes : évolution, délai, lieux, crimes, agents
const repondre = () => query
  .mockResolvedValueOnce({ rows: [{ debut: '2026-11-23', ajoutes: 2, captures: 1, alertes: 3, signalements: 4 }] })
  .mockResolvedValueOnce({ rows: [{ jours: 4.5, nombre: 2 }] })
  .mockResolvedValueOnce({ rows: [{ lieu: 'Métro Berri-UQAM', nombre: 3 }] })
  .mockResolvedValueOnce({ rows: [{ crime: 'Vol qualifié', nombre: 2 }] })
  .mockResolvedValueOnce({ rows: [{ agent: 'Chrysler Jean', ajoutes: 2, captures: 1, signalements: 0 }] });

beforeEach(() => query.mockReset());

describe('GET /api/stats', () => {
  test('refusé sans connexion', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.status).toBe(401);
  });

  test('tout agent connecté (policier compris) : les cinq statistiques, 30 jours par défaut', async () => {
    repondre();
    const res = await request(app).get('/api/stats').set('Authorization', bearer);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      periode: '30',
      evolution: { pas: 'semaine', points: [{ debut: '2026-11-23', ajoutes: 2, captures: 1, alertes: 3, signalements: 4 }] },
      delaiCapture: { jours: 4.5, nombre: 2 },
      lieux: [{ lieu: 'Métro Berri-UQAM', nombre: 3 }],
      crimes: [{ crime: 'Vol qualifié', nombre: 2 }],
      agents: [{ agent: 'Chrysler Jean', ajoutes: 2, captures: 1, signalements: 0 }],
    });
  });

  test('les dossiers archivés (#221) ne comptent dans aucune statistique', async () => {
    repondre();
    await request(app).get('/api/stats?periode=tout').set('Authorization', bearer);
    for (const [sql] of query.mock.calls) expect(sql).toMatch(/archived_at IS NULL/);
  });

  test('7 jours : un point par jour, 7 au plus; tout : par semaine, sans date de début', async () => {
    repondre();
    const sept = await request(app).get('/api/stats?periode=7').set('Authorization', bearer);
    expect(sept.body.evolution.pas).toBe('jour');
    expect(query.mock.calls[0][1][0]).toBe('day');
    expect(query.mock.calls[0][1][2]).toBe(7);

    query.mockReset();
    repondre();
    await request(app).get('/api/stats?periode=tout').set('Authorization', bearer);
    expect(query.mock.calls[0][1].slice(0, 2)).toEqual(['week', null]);
  });

  test('400 pour une période inconnue, sans requête SQL', async () => {
    const res = await request(app).get('/api/stats?periode=365').set('Authorization', bearer);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/7, 30 ou tout/);
    expect(query).not.toHaveBeenCalled();
  });
});
