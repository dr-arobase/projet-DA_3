/**
 * Mot de passe oublié, avec la VRAIE base PostgreSQL : un superviseur donne un mot de passe temporaire,
 * l'agent se connecte avec, ne peut rien faire d'autre que le changer, puis retrouve l'application.
 *
 * Si la base n'est pas joignable, ces tests sont ignorés. Pour les exécuter : docker start crimetracker-db
 */
import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcrypt';

process.env.JWT_SECRET ??= 'test-secret';

const { pool, initializeDatabase, closeDatabase } = await import('../../src/config/db.js');
const { default: app } = await import('../../src/app.js');
const { signToken } = await import('../../src/utils/jwt.js');

const dbAvailable = await pool.query('SELECT 1').then(() => true, () => false);
const describeDb = dbAvailable ? describe : describe.skip;

const SUPERVISEUR = 'TEST-MDP-SUP';
const AGENT = 'TEST-MDP-AGENT';
const ANCIEN = 'AncienMotDePasse!';
let superviseurId;
let agentId;

const bearerSuperviseur = () =>
  `Bearer ${signToken({ id: superviseurId, badge_number: SUPERVISEUR, role: 'superviseur', grade: 'lieutenant' })}`;

async function cleanUp() {
  const parAgents = '(SELECT id FROM app_user WHERE badge_number IN ($1, $2))';
  await pool.query(`DELETE FROM audit_log WHERE actor_id IN ${parAgents} OR (target_type = 'user' AND target_id IN ${parAgents})`, [SUPERVISEUR, AGENT]);
  await pool.query('DELETE FROM login_rate_limit');
  await pool.query('DELETE FROM app_user WHERE badge_number IN ($1, $2)', [SUPERVISEUR, AGENT]);
}

const creer = async (badge, role, grade) => (await pool.query(
  `INSERT INTO app_user (first_name, last_name, badge_number, email, password_hash, role, grade)
   VALUES ('Test', $1, $1, $2, $3, $4, $5) RETURNING id`,
  [badge, `${badge.toLowerCase()}@exemple.test`, await bcrypt.hash(ANCIEN, 10), role, grade]
)).rows[0].id;

beforeAll(async () => {
  if (!dbAvailable) return;
  await initializeDatabase();
  await cleanUp();
  superviseurId = await creer(SUPERVISEUR, 'superviseur', 'lieutenant');
  agentId = await creer(AGENT, 'policier', 'sergent_autres_fonctions');
});

afterAll(async () => {
  if (dbAvailable) await cleanUp();
  await closeDatabase();
});

describeDb('Mot de passe oublié (PostgreSQL)', () => {
  let temporaire;
  let cookieAgent;

  test('le superviseur réinitialise : un mot de passe temporaire, l\'ancien ne marche plus', async () => {
    const res = await request(app)
      .post(`/api/users/${agentId}/password/reinitialiser`)
      .set('Authorization', bearerSuperviseur());
    expect(res.status).toBe(200);
    temporaire = res.body.mot_de_passe_temporaire;

    const { rows } = await pool.query('SELECT mdp_temporaire FROM app_user WHERE id = $1', [agentId]);
    expect(rows[0].mdp_temporaire).toBe(true);

    const ancien = await request(app).post('/api/auth/login').send({ badge_number: AGENT, password: ANCIEN });
    expect(ancien.status).toBe(401);
  });

  test('l\'agent se connecte avec le mot de passe temporaire, mais ne peut que le changer', async () => {
    const connexion = await request(app).post('/api/auth/login').send({ badge_number: AGENT, password: temporaire });
    expect(connexion.status).toBe(200);
    expect(connexion.body.user.mdp_temporaire).toBe(true);
    cookieAgent = connexion.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ');

    const registre = await request(app).get('/api/criminals').set('Cookie', cookieAgent);
    expect(registre.status).toBe(403);
    expect(registre.body.code).toBe('MOT_DE_PASSE_A_CHANGER');
  });

  test('il choisit un nouveau mot de passe : l\'application lui est rendue', async () => {
    const csrf = cookieAgent.match(/crimetracker_csrf=([^;]+)/)?.[1];
    const change = await request(app)
      .post('/api/auth/change-password')
      .set('Cookie', cookieAgent)
      .set('X-CSRF-Token', csrf ?? '')
      .send({ old_password: temporaire, new_password: 'NouveauMotDePasse!' });
    expect(change.status).toBe(200);
    cookieAgent = change.headers['set-cookie'].map((c) => c.split(';')[0]).join('; ');

    const registre = await request(app).get('/api/criminals').set('Cookie', cookieAgent);
    expect(registre.status).toBe(200);
    const { rows } = await pool.query('SELECT mdp_temporaire FROM app_user WHERE id = $1', [agentId]);
    expect(rows[0].mdp_temporaire).toBe(false);
  });

  test('la réinitialisation est inscrite au journal d\'audit', async () => {
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS n FROM audit_log WHERE action = 'PASSWORD_RESET' AND target_id = $1 AND actor_id = $2",
      [agentId, superviseurId]
    );
    expect(rows[0].n).toBe(1);
  });
});
