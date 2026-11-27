/**
 * Tests des routes /api/criminals avec Supertest.
 * La base de données est simulée : aucun PostgreSQL requis.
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

const emitEvent = jest.fn();
const disconnectUser = jest.fn();
jest.unstable_mockModule('../../src/sockets/index.js', () => ({
  default: jest.fn(),
  emitEvent,
  emitToUsers: jest.fn(),
  disconnectUser,
}));

let authenticatedRole = 'policier';
jest.unstable_mockModule('../../src/utils/account-status.js', () => ({
  getAccountAuthInfo: jest.fn(async (id) => ({
    id, badge_number: 'PL-007', role: authenticatedRole, grade: 'sergent_autres_fonctions', is_active: true,
  })),
  publishAccountDeactivated: jest.fn(),
  listenForAccountDeactivations: jest.fn(),
}));

const { default: app } = await import('../../src/app.js');

const bearer = (role = 'policier') => (authenticatedRole = role) &&
  `Bearer ${jwt.sign({ id: 7, badge_number: 'PL-007', role, grade: 'sergent_autres_fonctions' }, 'test-secret')}`;

const dossier = { id: 1, first_name: 'Jean', last_name: 'Dupont', status: 'recherche', version: 1 };

beforeEach(() => {
  query.mockReset();
  emitEvent.mockReset();
});

describe('authentification requise', () => {
  test('401 sans jeton', async () => {
    const res = await request(app).get('/api/criminals');

    expect(res.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  test('403 avec un jeton invalide', async () => {
    const res = await request(app).get('/api/criminals').set('Authorization', 'Bearer faux');

    expect(res.status).toBe(403);
  });
});

describe('GET /api/criminals', () => {
  // findAll puis countAll sont lancés en parallèle
  const mockList = (rows, count) =>
    query.mockImplementation(async (sql) =>
      sql.includes('COUNT(*)') ? { rows: [{ count: String(count) }] } : { rows });

  test('200 avec la page 1 et 10 résultats par défaut', async () => {
    mockList([dossier], 1);

    const res = await request(app).get('/api/criminals').set('Authorization', bearer());

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1, data: [dossier] });
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/ORDER BY c\.added_at DESC/);
    expect(params).toEqual([10, 0]); // LIMIT 10 OFFSET 0
  });

  test('calcule l\'OFFSET et le nombre de pages', async () => {
    mockList([], 12);

    const res = await request(app).get('/api/criminals?page=3&limit=5').set('Authorization', bearer());

    expect(res.body).toMatchObject({ page: 3, limit: 5, total: 12, totalPages: 3 });
    expect(query.mock.calls[0][1]).toEqual([5, 10]);
  });

  test('revient aux valeurs par défaut si page / limit ne sont pas des nombres', async () => {
    mockList([], 0);

    const res = await request(app).get('/api/criminals?page=abc&limit=xyz').set('Authorization', bearer());

    expect(res.body.page).toBe(1);
    expect(query.mock.calls[0][1]).toEqual([10, 0]);
  });

  test('filtre par statut', async () => {
    mockList([dossier], 1);

    await request(app).get('/api/criminals?status=capture').set('Authorization', bearer());

    const [sql, params] = query.mock.calls[0];
    // Les dossiers archivés (#221) sont exclus en plus du filtre de statut
    expect(sql).toMatch(/WHERE c\.archived_at IS NULL AND c\.status = \$1/);
    expect(params).toEqual(['capture', 10, 0]);
  });

  test('recherche par nom (q), sur la liste ET le comptage', async () => {
    mockList([dossier], 1);

    const res = await request(app).get('/api/criminals?q=%20dupont%20').set('Authorization', bearer());

    expect(res.status).toBe(200);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/ILIKE \$1/);
    expect(params).toEqual(['%dupont%', 10, 0]); // espaces autour retirés
    const [sqlCount, paramsCount] = query.mock.calls[1];
    expect(sqlCount).toMatch(/COUNT\(\*\).*ILIKE \$1/s);
    expect(paramsCount).toEqual(['%dupont%']);
  });

  test('combine le statut et la recherche', async () => {
    mockList([], 0);

    await request(app).get('/api/criminals?status=recherche&q=Jean').set('Authorization', bearer());

    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/c\.status = \$1 AND .*ILIKE \$2/s);
    expect(params).toEqual(['recherche', '%Jean%', 10, 0]);
  });

  test('les jokers % et _ tapés par l\'agent sont cherchés tels quels', async () => {
    mockList([], 0);

    await request(app).get('/api/criminals?q=50%25_').set('Authorization', bearer());

    expect(query.mock.calls[0][1][0]).toBe('%50\\%\\_%');
  });

  test('une recherche vide est ignorée', async () => {
    mockList([], 0);

    await request(app).get('/api/criminals?q=%20%20').set('Authorization', bearer());

    expect(query.mock.calls[0][0]).not.toMatch(/ILIKE/);
    expect(query.mock.calls[0][1]).toEqual([10, 0]);
  });

  test('limite bornée entre 1 et 100, page au moins 1', async () => {
    mockList([], 0);

    const res = await request(app).get('/api/criminals?page=-2&limit=5000').set('Authorization', bearer());

    expect(res.body).toMatchObject({ page: 1, limit: 100 });
    expect(query.mock.calls[0][1]).toEqual([100, 0]);
  });

  test('400 si le statut filtré est inconnu', async () => {
    const res = await request(app).get('/api/criminals?status=INCONNU').set('Authorization', bearer());

    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  test('500 si la base de données plante', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    query.mockRejectedValue(new Error('DB down'));

    const res = await request(app).get('/api/criminals').set('Authorization', bearer());

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Erreur serveur');
    spy.mockRestore();
  });
});

describe('GET /api/criminals/:id', () => {
  test('200 avec le dossier', async () => {
    query.mockResolvedValue({ rows: [dossier] });

    const res = await request(app).get('/api/criminals/1').set('Authorization', bearer());

    expect(res.status).toBe(200);
    expect(res.body).toEqual(dossier);
  });

  test('404 si le dossier n\'existe pas', async () => {
    query.mockResolvedValue({ rows: [] });

    const res = await request(app).get('/api/criminals/999').set('Authorization', bearer());

    expect(res.status).toBe(404);
  });
});

describe('POST /api/criminals', () => {
  test('201 : crée le dossier au nom de l\'agent et diffuse criminal:added', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // INSERT
      .mockResolvedValueOnce({ rows: [dossier] }) // findById
      .mockResolvedValueOnce({ rows: [{ id: 99 }] }); // journal d'audit

    const res = await request(app)
      .post('/api/criminals')
      .set('Authorization', bearer())
      .send({ first_name: 'Jean', last_name: 'Dupont' });

    expect(res.status).toBe(201);
    expect(res.body.criminal).toEqual(dossier);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/INSERT INTO criminal/);
    expect(params[6]).toBe('recherche'); // statut par défaut
    expect(params[8]).toBe(7); // added_by = agent du jeton
    expect(emitEvent).toHaveBeenCalledWith('criminal:added', dossier);
    // #100 : la création est inscrite au journal d'audit
    const [sqlAudit, audit] = query.mock.calls[2];
    expect(sqlAudit).toMatch(/INSERT INTO audit_log/);
    expect(audit.slice(0, 4)).toEqual([7, 'CRIMINAL_CREATED', 'criminal', 1]);
  });

  test('400 si le prénom ou le nom manque', async () => {
    const res = await request(app)
      .post('/api/criminals')
      .set('Authorization', bearer())
      .send({ first_name: 'Jean' });

    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  test('400 si le statut est inconnu', async () => {
    const res = await request(app)
      .post('/api/criminals')
      .set('Authorization', bearer())
      .send({ first_name: 'Jean', last_name: 'Dupont', status: 'WANTED' });

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/criminals/:id', () => {
  const body = { first_name: 'Jean', last_name: 'Dupont', description: 'Modifié', version: 1 };

  // La requête UPDATE ne contient que les colonnes envoyées (#187) : on lit la valeur d'une colonne
  // d'après son paramètre ($n), sans dépendre de sa position
  const sqlUpdate = () => query.mock.calls.find(([sql]) => sql.includes('UPDATE criminal'));
  const valeur = (motif) => {
    const [sql, params] = sqlUpdate();
    const trouve = new RegExp(`${motif} \\$(\\d+)`).exec(sql);
    return trouve ? params[Number(trouve[1]) - 1] : undefined;
  };

  test('403 pour un policier', async () => {
    const res = await request(app).put('/api/criminals/1').set('Authorization', bearer()).send(body);

    expect(res.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  test('200 pour un superviseur et diffuse criminal:updated', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [dossier] });

    const res = await request(app).put('/api/criminals/1').set('Authorization', bearer('superviseur')).send(body);

    expect(res.status).toBe(200);
    expect(valeur('updated_by =')).toBe(7);
    expect(emitEvent).toHaveBeenCalledWith('criminal:updated', dossier);
  });

  test('404 si le dossier n\'existe pas', async () => {
    query.mockResolvedValue({ rows: [] });

    const res = await request(app).put('/api/criminals/999').set('Authorization', bearer('direction')).send(body);

    expect(res.status).toBe(404);
  });

  // #98 : avant, le PUT écrasait le dossier sans regarder la version
  test('400 sans version : le verrouillage optimiste est obligatoire', async () => {
    const { version, ...sansVersion } = body;
    const res = await request(app).put('/api/criminals/1').set('Authorization', bearer('superviseur')).send(sansVersion);

    expect(version).toBe(1);
    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  test('409 si quelqu\'un a modifié le dossier entre-temps : rien n\'est écrasé', async () => {
    const actuel = { ...dossier, version: 2 };
    query
      .mockResolvedValueOnce({ rows: [] }) // UPDATE … WHERE version = 1 : aucune ligne
      .mockResolvedValueOnce({ rows: [actuel] });

    const res = await request(app).put('/api/criminals/1').set('Authorization', bearer('superviseur')).send(body);

    expect(res.status).toBe(409);
    expect(res.body.criminal).toEqual(actuel);
    expect(valeur('AND version =')).toBe(1);
    expect(emitEvent).not.toHaveBeenCalled();
  });

  test('photo_url: null efface la photo; absent, la photo est gardée', async () => {
    query.mockResolvedValue({ rows: [dossier] });
    const envoyer = (corps) => request(app).put('/api/criminals/1').set('Authorization', bearer('superviseur')).send(corps);

    await envoyer({ ...body, photo_url: null });
    expect(valeur('CASE WHEN')).toBe(true);

    query.mockClear();
    await envoyer(body);
    expect(valeur('CASE WHEN')).toBe(false);
  });

  // #187 : un corps partiel effaçait les autres champs (description || null)
  test('#187 : avec seulement le prénom et le nom, la description et les crimes restent intacts', async () => {
    query.mockResolvedValue({ rows: [dossier] });

    const res = await request(app)
      .put('/api/criminals/1')
      .set('Authorization', bearer('superviseur'))
      .send({ first_name: 'Jean', last_name: 'Dupont', version: 1 });

    expect(res.status).toBe(200);
    const [sql] = sqlUpdate();
    expect(sql).toMatch(/first_name = \$/);
    expect(sql).toMatch(/last_name = \$/);
    for (const colonne of ['description', 'crimes', 'nationality', 'date_of_birth']) {
      expect(sql).not.toMatch(new RegExp(`${colonne} = `));
    }
  });

  test('#187 : un champ envoyé vide est effacé, les autres absents ne bougent pas', async () => {
    query.mockResolvedValue({ rows: [dossier] });

    await request(app)
      .put('/api/criminals/1')
      .set('Authorization', bearer('superviseur'))
      .send({ first_name: 'Jean', last_name: 'Dupont', description: '', version: 1 });

    expect(valeur('description =')).toBeNull();
    expect(sqlUpdate()[0]).not.toMatch(/crimes = /);
  });

  test('#187 : les champs envoyés sont enregistrés tels quels (sans les espaces autour)', async () => {
    query.mockResolvedValue({ rows: [dossier] });

    await request(app)
      .put('/api/criminals/1')
      .set('Authorization', bearer('superviseur'))
      .send({ first_name: 'Jean', last_name: 'Dupont', crimes: '  Vol  ', nationality: 'Canadienne', version: 1 });

    expect(valeur('crimes =')).toBe('Vol');
    expect(valeur('nationality =')).toBe('Canadienne');
  });

  test('#187 : le prénom et le nom restent obligatoires (400)', async () => {
    const res = await request(app)
      .put('/api/criminals/1')
      .set('Authorization', bearer('superviseur'))
      .send({ description: 'Seulement la description', version: 1 });

    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/criminals/:id/status', () => {
  const url = '/api/criminals/1/status';

  test('400 sans statut', async () => {
    const res = await request(app).patch(url).set('Authorization', bearer()).send({ version: 1 });

    expect(res.status).toBe(400);
  });

  test('400 avec un statut hors ENUM', async () => {
    const res = await request(app).patch(url).set('Authorization', bearer()).send({ status: 'EN_PRISON', version: 1 });

    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });

  test('400 sans version', async () => {
    const res = await request(app).patch(url).set('Authorization', bearer()).send({ status: 'capture' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/version/);
  });

  test('200 si la version correspond', async () => {
    const capture = { ...dossier, status: 'capture', version: 2 };
    query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] })
      .mockResolvedValueOnce({ rows: [capture] })
      .mockResolvedValueOnce({ rows: [{ id: 99 }] }); // journal d'audit

    const res = await request(app).patch(url).set('Authorization', bearer()).send({ status: 'capture', version: 1 });

    expect(res.status).toBe(200);
    expect(res.body.criminal).toEqual(capture);
    const [sql, params] = query.mock.calls[0];
    expect(sql).toMatch(/WHERE id = \$3 AND version = \$4/);
    expect(params).toEqual(['capture', 7, '1', 1]);
    expect(emitEvent).toHaveBeenCalledWith('criminal:updated', capture);
    // #100 : le changement de statut est inscrit au journal d'audit
    expect(query.mock.calls[2][1].slice(0, 5)).toEqual([7, 'CRIMINAL_STATUS_CHANGED', 'criminal', 1, '{"status":"capture"}']);
  });

  test('409 avec l\'état courant si la version est périmée', async () => {
    const current = { ...dossier, status: 'capture', version: 2 };
    query
      .mockResolvedValueOnce({ rows: [] }) // UPDATE : aucune ligne
      .mockResolvedValueOnce({ rows: [current] }); // le dossier existe

    const res = await request(app).patch(url).set('Authorization', bearer()).send({ status: 'libere', version: 1 });

    expect(res.status).toBe(409);
    expect(res.body.criminal).toEqual(current);
    expect(emitEvent).not.toHaveBeenCalled();
  });

  test('404 si le dossier n\'existe pas', async () => {
    query.mockResolvedValue({ rows: [] });

    const res = await request(app).patch(url).set('Authorization', bearer()).send({ status: 'libere', version: 1 });

    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/criminals/:id : retirer = archiver (#221)', () => {
  test('403 pour un policier', async () => {
    const res = await request(app).delete('/api/criminals/1').set('Authorization', bearer());

    expect(res.status).toBe(403);
  });

  test('200 pour un superviseur : archive sans rien effacer, journalise et diffuse criminal:removed', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // UPDATE … archived_at
      .mockResolvedValueOnce({ rows: [{ id: 99 }] }); // audit_log

    const res = await request(app).delete('/api/criminals/1').set('Authorization', bearer('superviseur'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Dossier archivé : il peut être réactivé depuis les archives', id: 1 });
    const [archivage, paramsArchivage] = query.mock.calls[0];
    expect(archivage).toMatch(/UPDATE criminal SET archived_at = now\(\)/);
    expect(archivage).not.toMatch(/DELETE/);
    expect(paramsArchivage).toEqual(['1', 7]);
    const [sql, params] = query.mock.calls[1];
    expect(sql).toMatch(/INSERT INTO audit_log/);
    expect(params.slice(0, 4)).toEqual([7, 'CRIMINAL_ARCHIVED', 'criminal', 1]);
    expect(emitEvent).toHaveBeenCalledWith('criminal:removed', { id: 1 });
  });

  test('404 si le dossier n\'existe pas', async () => {
    query.mockResolvedValue({ rows: [] });

    const res = await request(app).delete('/api/criminals/999').set('Authorization', bearer('direction'));

    expect(res.status).toBe(404);
  });
});

describe('POST /api/criminals/:id/restore : réactiver un dossier archivé (#221)', () => {
  test('403 pour un policier, rien n\'est écrit', async () => {
    const res = await request(app).post('/api/criminals/1/restore').set('Authorization', bearer());

    expect(res.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  test('200 pour un superviseur : le dossier revient, journalisé, et diffusé comme un ajout', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 1, status: 'recherche' }] }) // UPDATE … archived_at = NULL
      .mockResolvedValueOnce({ rows: [dossier] }) // findById
      .mockResolvedValueOnce({ rows: [{ id: 99 }] }); // audit_log

    const res = await request(app).post('/api/criminals/1/restore').set('Authorization', bearer('superviseur'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ message: 'Dossier réactivé', criminal: dossier });
    expect(query.mock.calls[0][0]).toMatch(/SET archived_at = NULL[\s\S]*archived_at IS NOT NULL/);
    expect(query.mock.calls[2][1].slice(0, 4)).toEqual([7, 'CRIMINAL_RESTORED', 'criminal', 1]);
    expect(emitEvent).toHaveBeenCalledWith('criminal:added', dossier);
  });

  test('404 si le dossier n\'est pas archivé (ou n\'existe pas)', async () => {
    query.mockResolvedValue({ rows: [] });

    const res = await request(app).post('/api/criminals/5/restore').set('Authorization', bearer('direction'));

    expect(res.status).toBe(404);
    expect(emitEvent).not.toHaveBeenCalled();
  });
});

describe('GET /api/criminals?archived=true : la liste des archives (#221)', () => {
  const mockList = (rows, count) =>
    query.mockImplementation(async (sql) => (sql.includes('COUNT(*)') ? { rows: [{ count: String(count) }] } : { rows }));

  test('sans le filtre, les dossiers archivés sont exclus du registre', async () => {
    mockList([dossier], 1);

    await request(app).get('/api/criminals').set('Authorization', bearer());

    expect(query.mock.calls[0][0]).toMatch(/c\.archived_at IS NULL/);
  });

  test('403 pour un policier', async () => {
    const res = await request(app).get('/api/criminals?archived=true').set('Authorization', bearer());

    expect(res.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  test('200 pour un superviseur : seulement les archivés, les derniers archivés en premier', async () => {
    mockList([{ ...dossier, archived_at: '2026-11-27T15:00:00Z', archived_by: 'Eric Tremblay' }], 1);

    const res = await request(app).get('/api/criminals?archived=true').set('Authorization', bearer('superviseur'));

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(query.mock.calls[0][0]).toMatch(/c\.archived_at IS NOT NULL[\s\S]*ORDER BY c\.archived_at DESC/);
  });

  test('400 pour une valeur inconnue, sans requête SQL', async () => {
    const res = await request(app).get('/api/criminals?archived=oui').set('Authorization', bearer('direction'));

    expect(res.status).toBe(400);
    expect(query).not.toHaveBeenCalled();
  });
});
