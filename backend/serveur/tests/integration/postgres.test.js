/**
 * Tests d'intégration avec la VRAIE base PostgreSQL (conteneur crimetracker-db).
 *
 * Si la base n'est pas joignable, ces tests sont ignorés (skipped) au lieu d'échouer.
 * Pour les exécuter : docker start crimetracker-db
 *
 * Les tests créent leurs propres données (matricule TEST-JEST) et les suppriment à la fin.
 */
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import http from 'node:http';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { io as ioClient } from 'socket.io-client';

process.env.JWT_SECRET ??= 'test-secret';

const { pool, initializeDatabase, closeDatabase } = await import('../../src/config/db.js');
const { default: app } = await import('../../src/app.js');
const { signToken } = await import('../../src/utils/jwt.js');
const { default: registerSockets, disconnectUser } = await import('../../src/sockets/index.js');
const { listenForAccountDeactivations, publishAccountDeactivated } =
  await import('../../src/utils/account-status.js');

const dbAvailable = await pool.query('SELECT 1').then(() => true, () => false);
const describeDb = dbAvailable ? describe : describe.skip;

const BADGE = 'TEST-JEST';
const BADGE_2 = 'TEST-JEST-2'; // second agent, pour les groupes de la messagerie
const PASSWORD = 'MotDePasseTest!';
let userId;
let userId2;
let sessionVersion = 0;

// Jetons signés pour l'utilisateur de test, avec le rôle voulu (RBAC)
const bearer = (role = 'policier') =>
  `Bearer ${signToken({ id: userId, badge_number: BADGE, role, grade: 'sergent_autres_fonctions', session_version: sessionVersion })}`;

async function cleanUp() {
  const byTestUser = '(SELECT id FROM app_user WHERE badge_number = $1)';
  // Groupes et messages des deux agents de test (la suppression du groupe emporte ses messages)
  const testUsers = `(SELECT id FROM app_user WHERE badge_number IN ($1, $2))`;
  await pool.query(`DELETE FROM message_group WHERE created_by IN ${testUsers}`, [BADGE, BADGE_2]);
  await pool.query(`DELETE FROM message_group_member WHERE user_id IN ${testUsers}`, [BADGE, BADGE_2]);
  await pool.query(
    `DELETE FROM message WHERE sender_id IN ${testUsers} OR recipient_id IN ${testUsers}`,
    [BADGE, BADGE_2]
  );
  await pool.query('DELETE FROM app_user WHERE badge_number = $1', [BADGE_2]);
  await pool.query(`DELETE FROM audit_log WHERE actor_id IN ${byTestUser}`, [BADGE]);
  await pool.query(`DELETE FROM alert WHERE issued_by IN ${byTestUser}`, [BADGE]);
  await pool.query(`DELETE FROM sighting WHERE reported_by IN ${byTestUser}`, [BADGE]);
  await pool.query(
    'DELETE FROM criminal WHERE added_by IN (SELECT id FROM app_user WHERE badge_number = $1)',
    [BADGE]
  );
  await pool.query('DELETE FROM app_user WHERE badge_number = $1', [BADGE]);
}

beforeAll(async () => {
  if (!dbAvailable) return;
  await initializeDatabase();
  await cleanUp();
  const hash = await bcrypt.hash(PASSWORD, 4);
  const { rows } = await pool.query(
    `INSERT INTO app_user (first_name, last_name, badge_number, email, password_hash, role, grade)
     VALUES ('Test', 'Jest', $1, 'test-jest@crimetracker.local', $2, 'policier', 'sergent_autres_fonctions')
     RETURNING id`,
    [BADGE, hash]
  );
  userId = rows[0].id;
  const second = await pool.query(
    `INSERT INTO app_user (first_name, last_name, badge_number, email, password_hash, role, grade)
     VALUES ('Test', 'Jest Deux', $1, 'test-jest-2@crimetracker.local', $2, 'policier', 'sergent_autres_fonctions')
     RETURNING id`,
    [BADGE_2, hash]
  );
  userId2 = second.rows[0].id;
});

afterAll(async () => {
  if (dbAvailable) await cleanUp();
  await closeDatabase();
});

describeDb('Intégration PostgreSQL', () => {
  describe('schéma', () => {
    test('toutes les tables existent', async () => {
      const { rows } = await pool.query(
        `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`
      );
      const tables = rows.map((r) => r.table_name);

      expect(tables).toEqual(
        expect.arrayContaining([
          'app_user',
          'criminal',
          'sighting',
          'alert',
          'audit_log',
          'login_rate_limit',
          'attachment_upload_quota',
        ])
      );
    });

    test('initializeDatabase est idempotent (peut être relancé)', async () => {
      await expect(initializeDatabase()).resolves.not.toThrow();
    });
  });

  describe('authentification', () => {
    let token;

    test('login réussi avec un vrai hash bcrypt', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ badge_number: BADGE, password: PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ id: userId, badge_number: BADGE, role: 'policier' });
      const sessionCookie = res.headers['set-cookie']
        .find((cookie) => cookie.startsWith('crimetracker_session='));
      token = sessionCookie.split(';')[0].slice('crimetracker_session='.length);
    });

    test('login refusé avec un mauvais mot de passe', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ badge_number: BADGE, password: 'faux' });

      expect(res.status).toBe(401);
    });

    test('logout avec le jeton obtenu', async () => {
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      sessionVersion += 1;
    });

    test('un jeton copié avant la déconnexion reçoit 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Cookie', `crimetracker_session=${token}`);

      expect(res.status).toBe(401);
    });

    test('un ancien jeton est refusé immédiatement après la désactivation du compte', async () => {
      const token = signToken({ id: userId, role: 'policier' });
      await pool.query('UPDATE app_user SET is_active = false WHERE id = $1', [userId]);

      try {
        const res = await request(app)
          .get('/api/auth/me')
          .set('Authorization', `Bearer ${token}`);

        expect(res.status).toBe(401);
      } finally {
        await pool.query('UPDATE app_user SET is_active = true WHERE id = $1', [userId]);
      }
    });

    test('propage une désactivation via PostgreSQL LISTEN/NOTIFY', async () => {
      const httpServer = http.createServer();
      const socketServer = registerSockets(httpServer);
      let stopListening;
      let socket;

      try {
        await new Promise((resolve) => httpServer.listen(0, resolve));
        stopListening = await listenForAccountDeactivations((id) => {
          if (id === Number(userId)) disconnectUser(id);
        });
        socket = ioClient(`http://localhost:${httpServer.address().port}`, {
          auth: { token: signToken({ id: userId, role: 'policier', session_version: sessionVersion }) },
          reconnection: false,
        });
        await new Promise((resolve, reject) => {
          socket.once('connect', resolve);
          socket.once('connect_error', reject);
        });

        const disconnected = new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('Le WebSocket est resté connecté après la désactivation.')),
            5000
          );
          socket.once('disconnect', (reason) => {
            clearTimeout(timeout);
            resolve(reason);
          });
        });

        await pool.query('UPDATE app_user SET is_active = false WHERE id = $1', [userId]);
        await publishAccountDeactivated(userId);

        await expect(disconnected).resolves.toBe('io server disconnect');
      } finally {
        socket?.disconnect();
        if (stopListening) await stopListening();
        await new Promise((resolve) => socketServer.close(resolve));
        await pool.query('UPDATE app_user SET is_active = true WHERE id = $1', [userId]);
      }
    });
  });

  describe('API /api/criminals (verrouillage optimiste, rôles, temps réel)', () => {
    let criminalId;
    let version;
    let statistiquesAvantArchivage;

    test('POST crée un dossier au nom de l\'agent connecté', async () => {
      const res = await request(app)
        .post('/api/criminals')
        .set('Authorization', bearer())
        .send({ first_name: 'Api', last_name: 'Integration', crimes: 'Vol' });

      expect(res.status).toBe(201);
      expect(res.body.criminal).toMatchObject({
        last_name: 'Integration', status: 'recherche', version: 1, added_by: 'Test Jest',
      });
      criminalId = res.body.criminal.id;
      version = res.body.criminal.version;
    });

    test('GET filtre par statut et renvoie le total', async () => {
      const res = await request(app)
        .get('/api/criminals?status=recherche&limit=100')
        .set('Authorization', bearer());

      expect(res.status).toBe(200);
      expect(res.body.total).toBeGreaterThanOrEqual(1);
      expect(res.body.data.every((c) => c.status === 'recherche')).toBe(true);
    });

    test('PATCH status avec la bonne version réussit et le trigger incrémente la version', async () => {
      const res = await request(app)
        .patch(`/api/criminals/${criminalId}/status`)
        .set('Authorization', bearer())
        .send({ status: 'capture', version });

      expect(res.status).toBe(200);
      expect(res.body.criminal).toMatchObject({ status: 'capture', version: version + 1 });
    });

    test('PATCH status avec une version périmée renvoie 409 et l\'état courant', async () => {
      const res = await request(app)
        .patch(`/api/criminals/${criminalId}/status`)
        .set('Authorization', bearer())
        .send({ status: 'libere', version });

      expect(res.status).toBe(409);
      expect(res.body.criminal).toMatchObject({ status: 'capture', version: version + 1 });
    });

    test('PUT est refusé à un policier (403)', async () => {
      const res = await request(app)
        .put(`/api/criminals/${criminalId}`)
        .set('Authorization', bearer())
        .send({ first_name: 'Api', last_name: 'Integration' });

      expect(res.status).toBe(403);
    });

    test('PUT par un superviseur met à jour le dossier', async () => {
      await pool.query("UPDATE app_user SET role = 'superviseur' WHERE id = $1", [userId]);
      const { rows: [{ version }] } = await pool.query('SELECT version FROM criminal WHERE id = $1', [criminalId]);
      const res = await request(app)
        .put(`/api/criminals/${criminalId}`)
        .set('Authorization', bearer('superviseur'))
        .send({ first_name: 'Api', last_name: 'Modifié', description: 'Mis à jour', version });

      expect(res.status).toBe(200);
      expect(res.body.criminal).toMatchObject({ last_name: 'Modifié', updated_by: 'Test Jest', version: version + 1 });
    });

    // #187 : un corps partiel ne doit pas effacer les champs absents, sur une vraie base
    test('PUT avec seulement le prénom et le nom garde la description', async () => {
      const { rows: [avant] } = await pool.query('SELECT version, description FROM criminal WHERE id = $1', [criminalId]);
      expect(avant.description).toBe('Mis à jour');

      const res = await request(app)
        .put(`/api/criminals/${criminalId}`)
        .set('Authorization', bearer('superviseur'))
        .send({ first_name: 'Api', last_name: 'Partiel', version: avant.version });

      expect(res.status).toBe(200);
      expect(res.body.criminal).toMatchObject({ last_name: 'Partiel', description: 'Mis à jour', version: avant.version + 1 });
    });

    // #98 : une version périmée ne doit rien écraser, sur une vraie base
    test('PUT avec une version périmée : 409 et le dossier reste intact', async () => {
      const { rows: [avant] } = await pool.query('SELECT version, last_name FROM criminal WHERE id = $1', [criminalId]);
      const res = await request(app)
        .put(`/api/criminals/${criminalId}`)
        .set('Authorization', bearer('superviseur'))
        .send({ first_name: 'Api', last_name: 'Écrasé', version: avant.version - 1 });

      expect(res.status).toBe(409);
      const { rows: [apres] } = await pool.query('SELECT version, last_name FROM criminal WHERE id = $1', [criminalId]);
      expect(apres).toEqual(avant);
    });

    test('POST /api/sightings signale une observation', async () => {
      const res = await request(app)
        .post('/api/sightings')
        .set('Authorization', bearer())
        .send({ criminal_id: criminalId, location: 'Montréal', notes: 'Vu au métro' });

      expect(res.status).toBe(201);
      expect(res.body.sighting).toMatchObject({ criminal_id: criminalId, reported_by: 'Test Jest' });
    });

    test('GET /api/sightings (superviseur) renvoie l\'historique', async () => {
      await pool.query("UPDATE app_user SET role = 'superviseur' WHERE id = $1", [userId]);
      const res = await request(app)
        .get(`/api/sightings?criminal_id=${criminalId}`)
        .set('Authorization', bearer('superviseur'));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('POST /api/alerts (superviseur) diffuse une alerte et l\'inscrit au journal', async () => {
      await pool.query("UPDATE app_user SET role = 'superviseur' WHERE id = $1", [userId]);
      const res = await request(app)
        .post('/api/alerts')
        .set('Authorization', bearer('superviseur'))
        .send({ message: 'Individu dangereux', severity: 'urgent', criminal_id: criminalId });

      expect(res.status).toBe(201);
      expect(res.body.alert).toMatchObject({ severity: 'urgent', issued_by: 'Test Jest' });
      const stats = await request(app).get('/api/stats?periode=7').set('Authorization', bearer('superviseur'));
      expect(stats.status).toBe(200);
      statistiquesAvantArchivage = stats.body;
    });

    test('DELETE par un superviseur retire le dossier', async () => {
      await pool.query("UPDATE app_user SET role = 'superviseur' WHERE id = $1", [userId]);
      const res = await request(app)
        .delete(`/api/criminals/${criminalId}`)
        .set('Authorization', bearer('superviseur'));

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(criminalId);
    });

    // #221 : retirer = archiver; rien n'est effacé et un superviseur peut réactiver
    test('le dossier archivé est encore en base, mais plus dans le registre ni signalable', async () => {
      const { rows } = await pool.query('SELECT archived_at FROM criminal WHERE id = $1', [criminalId]);
      expect(rows[0].archived_at).not.toBeNull();

      const fiche = await request(app).get(`/api/criminals/${criminalId}`).set('Authorization', bearer('superviseur'));
      expect(fiche.status).toBe(404);
      const registre = await request(app).get('/api/criminals?limit=100').set('Authorization', bearer('superviseur'));
      expect(registre.body.data.map((c) => c.id)).not.toContain(criminalId);
      const archives = await request(app).get('/api/criminals?archived=true&limit=100').set('Authorization', bearer('superviseur'));
      expect(archives.body.data.find((c) => c.id === criminalId)).toMatchObject({ archived_by: 'Test Jest' });

      const signalement = await request(app)
        .post('/api/sightings')
        .set('Authorization', bearer('superviseur'))
        .send({ criminal_id: criminalId, location: 'Métro Mont-Royal' });
      expect(signalement.status).toBe(404);

      const recents = await request(app).get('/api/sightings/recent?limit=500').set('Authorization', bearer('superviseur'));
      expect(recents.body.every((s) => s.criminal_id !== criminalId)).toBe(true);
      const alertes = await request(app).get('/api/alerts?limit=100').set('Authorization', bearer('superviseur'));
      expect(alertes.body.data.some((a) => a.criminal_id === criminalId)).toBe(false);
      const stats = await request(app).get('/api/stats?periode=7').set('Authorization', bearer('superviseur'));
      expect(stats.status).toBe(200);
      const somme = (points, cle) => points.reduce((total, point) => total + point[cle], 0);
      expect(somme(stats.body.evolution.points, 'alertes')).toBe(somme(statistiquesAvantArchivage.evolution.points, 'alertes') - 1);
      expect(somme(stats.body.evolution.points, 'signalements')).toBe(somme(statistiquesAvantArchivage.evolution.points, 'signalements') - 1);
    });

    test('réactiver remet le dossier dans le registre, tel qu\'il était', async () => {
      const res = await request(app)
        .post(`/api/criminals/${criminalId}/restore`)
        .set('Authorization', bearer('superviseur'));
      expect(res.status).toBe(200);
      expect(res.body.criminal).toMatchObject({ id: criminalId, archived_at: null });

      const fiche = await request(app).get(`/api/criminals/${criminalId}`).set('Authorization', bearer('superviseur'));
      expect(fiche.status).toBe(200);

      const recents = await request(app).get('/api/sightings/recent?limit=500').set('Authorization', bearer('superviseur'));
      expect(recents.body.some((s) => s.criminal_id === criminalId)).toBe(true);
      const alertes = await request(app).get('/api/alerts?limit=100').set('Authorization', bearer('superviseur'));
      expect(alertes.body.data.some((a) => a.criminal_id === criminalId)).toBe(true);
      const stats = await request(app).get('/api/stats?periode=7').set('Authorization', bearer('superviseur'));
      expect(stats.status).toBe(200);
      const somme = (points, cle) => points.reduce((total, point) => total + point[cle], 0);
      expect(somme(stats.body.evolution.points, 'alertes')).toBe(somme(statistiquesAvantArchivage.evolution.points, 'alertes'));
      expect(somme(stats.body.evolution.points, 'signalements')).toBe(somme(statistiquesAvantArchivage.evolution.points, 'signalements'));

      // On le retire de nouveau, pour que la suite du fichier le trouve comme avant (archivé)
      await request(app).delete(`/api/criminals/${criminalId}`).set('Authorization', bearer('superviseur'));
    });

    // M35 : le SQL des statistiques tourne vraiment sur PostgreSQL, pour chaque période
    test.each(['7', '30', 'tout'])('GET /api/stats?periode=%s : les cinq statistiques, sans dossier archivé', async (periode) => {
      const res = await request(app).get(`/api/stats?periode=${periode}`).set('Authorization', bearer('policier'));

      expect(res.status).toBe(200);
      expect(res.body.periode).toBe(periode);
      expect(res.body.evolution.points.length).toBeGreaterThan(0);
      expect(res.body.evolution.points[0]).toEqual(expect.objectContaining({
        ajoutes: expect.any(Number), captures: expect.any(Number), alertes: expect.any(Number), signalements: expect.any(Number),
      }));
      if (periode === '7') expect(res.body.evolution.points).toHaveLength(7);
      expect(res.body.delaiCapture).toEqual(expect.objectContaining({ nombre: expect.any(Number) }));
      for (const liste of ['lieux', 'crimes', 'agents']) expect(Array.isArray(res.body[liste])).toBe(true);
    });

    test('GET /api/audit-logs (direction) contient les actions sensibles', async () => {
      await pool.query("UPDATE app_user SET role = 'direction' WHERE id = $1", [userId]);
      const res = await request(app)
        .get('/api/audit-logs?limit=100')
        .set('Authorization', bearer('direction'));

      expect(res.status).toBe(200);
      const actions = res.body.data.filter((l) => l.actor === 'Test Jest').map((l) => l.action);
      expect(actions).toEqual(expect.arrayContaining(['ALERT_ISSUED', 'CRIMINAL_ARCHIVED']));
    });
  });

  describe('API /api/messages/groups (groupes de la messagerie)', () => {
    const agent2 = () => `Bearer ${signToken({ id: userId2, badge_number: BADGE_2, role: 'policier', session_version: 0 })}`;
    let groupId;

    test('création : le créateur et le membre choisi sont dans le groupe', async () => {
      const res = await request(app)
        .post('/api/messages/groups')
        .set('Authorization', bearer())
        .send({ name: 'Groupe de test', member_ids: [userId2] });

      expect(res.status).toBe(201);
      expect(res.body.created_by).toBe(userId);
      expect(res.body.members.map((m) => m.id).sort()).toEqual([userId, userId2].sort());
      groupId = res.body.id;
    });

    test("un message du créateur est non lu pour l'autre membre, puis lu après lecture", async () => {
      const envoi = await request(app)
        .post(`/api/messages/groups/${groupId}/messages`)
        .set('Authorization', bearer())
        .send({ body: 'Rendez-vous au poste' });
      expect(envoi.status).toBe(201);
      expect(envoi.body.data.sender_last_name).toBe('Jest');

      const avant = await request(app).get('/api/messages/groups').set('Authorization', agent2());
      expect(Number(avant.body.find((g) => g.id === groupId).unread)).toBe(1);

      const fil = await request(app).get(`/api/messages/groups/${groupId}`).set('Authorization', agent2());
      expect(fil.body.messages.map((m) => m.body)).toEqual(['Rendez-vous au poste']);

      const apres = await request(app).get('/api/messages/groups').set('Authorization', agent2());
      expect(Number(apres.body.find((g) => g.id === groupId).unread)).toBe(0);
    });

    test("le créateur quitte : l'autre membre devient gestionnaire; il quitte à son tour : le groupe disparaît", async () => {
      const depart = await request(app)
        .delete(`/api/messages/groups/${groupId}/members/${userId}`)
        .set('Authorization', bearer());
      expect(depart.status).toBe(200);
      expect(depart.body.created_by).toBe(userId2);

      const dernier = await request(app)
        .delete(`/api/messages/groups/${groupId}/members/${userId2}`)
        .set('Authorization', agent2());
      expect(dernier.body.created_by).toBeNull();

      const { rows } = await pool.query('SELECT 1 FROM message_group WHERE id = $1', [groupId]);
      expect(rows).toHaveLength(0);
    });

    test('la base refuse un message sans destinataire ni groupe', async () => {
      await expect(
        pool.query('INSERT INTO message (sender_id, body) VALUES ($1, $2)', [userId, 'Perdu'])
      ).rejects.toThrow(/message_destination/);
    });
  });
});
