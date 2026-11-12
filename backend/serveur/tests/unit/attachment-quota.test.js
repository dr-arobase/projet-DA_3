import { describe, test, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';

process.env.DATABASE_URL = 'sqlite::memory:';

const { pool, closeDatabase } = await import('../../src/config/db.js');
const { reserveAttachmentQuota } = await import('../../src/middleware/attachment-quota.js');

const AUJOURDHUI = 1_800_000_000_000;
const DEUX_CENTS_MO = 200 * 1024 * 1024;
const DIX_MO = DEUX_CENTS_MO / 20;

beforeAll(async () => {
  await pool.query('CREATE TABLE app_user (id INTEGER PRIMARY KEY)');
  await pool.query('INSERT INTO app_user (id) VALUES (1), (2)');
  await pool.query(`
    CREATE TABLE attachment_upload_quota (
      user_id INTEGER NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
      window_start INTEGER NOT NULL,
      upload_count INTEGER NOT NULL,
      uploaded_bytes INTEGER NOT NULL,
      PRIMARY KEY (user_id, window_start)
    )
  `);
});

beforeEach(async () => {
  await pool.query('DELETE FROM attachment_upload_quota');
});

afterAll(async () => {
  await closeDatabase();
});

describe('quota journalier des pièces jointes', () => {
  test('refuse le 51e envoi de la même journée, mais sépare les agents', async () => {
    for (let i = 0; i < 50; i += 1) {
      await expect(reserveAttachmentQuota(1, 1, AUJOURDHUI)).resolves.not.toBeNull();
    }

    await expect(reserveAttachmentQuota(1, 1, AUJOURDHUI)).resolves.toBeNull();
    await expect(reserveAttachmentQuota(2, 1, AUJOURDHUI)).resolves.not.toBeNull();
  });

  test('refuse de dépasser 200 Mo par jour, même avant 50 fichiers', async () => {
    for (let i = 0; i < 20; i += 1) {
      await expect(reserveAttachmentQuota(1, DIX_MO, AUJOURDHUI)).resolves.not.toBeNull();
    }

    await expect(reserveAttachmentQuota(1, 1, AUJOURDHUI)).resolves.toBeNull();
  });

  test('ouvre une nouvelle fenêtre de quota au jour suivant', async () => {
    for (let i = 0; i < 50; i += 1) {
      await reserveAttachmentQuota(1, 1, AUJOURDHUI);
    }

    await expect(reserveAttachmentQuota(1, 1, AUJOURDHUI + 24 * 60 * 60 * 1000))
      .resolves.not.toBeNull();
  });
});
