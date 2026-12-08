import { describe, test, expect } from '@jest/globals';
import request from 'supertest';

process.env.JWT_SECRET = 'test-secret';
process.env.SOCKET_ALLOWED_ORIGINS = 'http://localhost:8080,http://localhost:5173';

const { default: app } = await import('../../src/app.js');
const { createCsrfToken } = await import('../../src/utils/csrf.js');
const { COOKIE_NAME, CSRF_COOKIE_NAME } = await import('../../src/utils/session.js');

const routesMutantes = [
  ['/api/criminals', 'dossiers'],
  ['/api/alerts', 'alertes'],
  ['/api/messages', 'messages'],
  ['/api/users', 'utilisateurs'],
  ['/api/auth/change-password', 'profil'],
  ['/api/sightings', 'signalements'],
];

const cookieAvecSession = (csrf) => `${COOKIE_NAME}=session${csrf ? `; ${CSRF_COOKIE_NAME}=${csrf}` : ''}`;

describe('protection CSRF des routes mutantes', () => {
  test.each(routesMutantes)('refuse %s (%s) sans cookie CSRF', async (chemin) => {
    const reponse = await request(app)
      .post(chemin)
      .set('Cookie', cookieAvecSession())
      .send({});

    expect(reponse.status).toBe(403);
    expect(reponse.body).toEqual({ message: 'Jeton CSRF manquant ou invalide.' });
  });

  test.each(routesMutantes)('refuse %s (%s) avec un jeton CSRF incorrect', async (chemin) => {
    const csrfValide = createCsrfToken();
    const reponse = await request(app)
      .post(chemin)
      .set('Cookie', cookieAvecSession(csrfValide))
      .set('X-CSRF-Token', `${csrfValide}-falsifie`)
      .send({});

    expect(reponse.status).toBe(403);
    expect(reponse.body).toEqual({ message: 'Jeton CSRF manquant ou invalide.' });
  });
});
