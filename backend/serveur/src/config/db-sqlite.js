/**
 * Adaptateur SQLite EN MÉMOIRE, réservé aux tests automatisés : DATABASE_URL=sqlite::memory:
 *
 * Ce n'est PAS une base pour faire tourner l'application (#87) : schema.sql et les requêtes
 * des modèles sont écrits pour PostgreSQL (types ENUM, SERIAL, json_agg, ILIKE…).
 * Pour développer sans installer PostgreSQL : docker compose up -d postgres.
 */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const target = process.env.DATABASE_URL?.slice('sqlite:'.length) || 'crimetracker.sqlite';
const dbPath = target === ':memory:' ? target : fileURLToPath(new URL(`../../${target}`, import.meta.url));

if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);

// Les lecteurs (un autre processus) ne bloquent pas le serveur.
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

/** Exécute une requête écrite pour pg et répond comme pg. */
async function query(sql, params = []) {
  // $1, $2… deviennent des « ? » anonymes ; on range les valeurs dans l'ordre
  // où les placeholders apparaissent (un même $n peut revenir plusieurs fois).
  const order = [];
  const statement = db.prepare(sql.replace(/\$(\d+)/g, (_, n) => {
    order.push(Number(n) - 1);
    return '?';
  }));
  const values = order
    .map((i) => params[i])
    .map((v) => (typeof v === 'boolean' ? Number(v) : v));

  if (/^\s*(SELECT|WITH)\b/i.test(sql) || /\bRETURNING\b/i.test(sql)) {
    const rows = statement.all(...values);
    return { rows, rowCount: rows.length };
  }
  const { changes } = statement.run(...values);
  return { rows: [], rowCount: changes };
}

// SQLite n'a qu'une connexion : « l'emprunter » revient à la rendre telle quelle.
export const pool = {
  query,
  async connect() {
    return { query, release() {} };
  },
};

/** Refuse de démarrer l'application sur SQLite, avec la marche à suivre (#87). */
export async function initializeDatabase() {
<<<<<<< HEAD
  db.exec(readSql('schema.sql'));
  // Les bases SQLite déjà créées doivent aussi recevoir la nouvelle colonne de révocation.
  const userColumns = db.prepare('PRAGMA table_info(app_user)').all();
  if (!userColumns.some(({ name }) => name === 'session_version')) {
    db.exec('ALTER TABLE app_user ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0');
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS attachment_upload_quota (
      user_id INTEGER NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
      window_start INTEGER NOT NULL,
      upload_count INTEGER NOT NULL,
      uploaded_bytes INTEGER NOT NULL,
      PRIMARY KEY (user_id, window_start)
    );
    CREATE TABLE IF NOT EXISTS login_rate_limit (
      client_key TEXT PRIMARY KEY,
      window_start INTEGER NOT NULL,
      failed_attempts INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_login_rate_limit_window
      ON login_rate_limit(window_start);
  `);

  const { rows } = await query('SELECT COUNT(*) AS n FROM app_user');
  if (rows[0].n === 0) {
    db.exec(readSql('seed.sql'));
  }
}

function readSql(name) {
  // Correction du chemin vers database/
  return readFileSync(new URL(`../../database/${name}`, import.meta.url), 'utf8');
=======
  throw new Error(
    'SQLite ne sert qu\'aux tests : l\'application exige PostgreSQL. '
    + 'Lancez « docker compose up -d postgres » puis retirez DATABASE_URL=sqlite:… du fichier .env.'
  );
>>>>>>> main
}

/** Ferme le fichier. */
export async function closeDatabase() {
  db.close();
}
