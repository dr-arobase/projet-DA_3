import { pool } from '../config/db.js';

const SELECT_WITH_NAMES = `
  SELECT
    c.id, c.first_name, c.last_name, c.date_of_birth, c.nationality,
    c.photo_url, c.status, c.description, c.crimes, c.version,
    c.last_known_address, c.latitude, c.longitude,
    c.added_at, c.updated_at,
    (au.first_name || ' ' || au.last_name) AS added_by,
    (uu.first_name || ' ' || uu.last_name) AS updated_by
  FROM criminal c
  LEFT JOIN app_user au ON c.added_by = au.id
  LEFT JOIN app_user uu ON c.updated_by = uu.id
`;

function buildFilters({ status, search } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    const index = params.length;
    conditions.push(`((c.first_name || ' ' || c.last_name) ILIKE $${index} ESCAPE '\\' OR (c.last_name || ' ' || c.first_name) ILIKE $${index} ESCAPE '\\')`);
  }

  return {
    where: conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

export const findAll = async ({ limit = 10, offset = 0, status, search } = {}) => {
  const { where, params } = buildFilters({ status, search });
  const result = await pool.query(
    `${SELECT_WITH_NAMES}${where} ORDER BY c.added_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return result.rows;
};

export const countAll = async ({ status, search } = {}) => {
  const { where, params } = buildFilters({ status, search });
  const result = await pool.query(`SELECT COUNT(*) FROM criminal c${where}`, params);
  return Number.parseInt(result.rows[0].count, 10);
};

export const findById = async (id) => {
  const result = await pool.query(`${SELECT_WITH_NAMES} WHERE c.id = $1`, [id]);
  return result.rows[0] || null;
};

export const create = async ({
  first_name, last_name, date_of_birth, nationality,
  description, crimes, status, photo_url, added_by,
  last_known_address, latitude, longitude,
}) => {
  const result = await pool.query(`
    INSERT INTO criminal
      (first_name, last_name, date_of_birth, nationality, description, crimes, status, photo_url, added_by,
       last_known_address, latitude, longitude)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    RETURNING *
  `, [
    first_name, last_name, date_of_birth || null, nationality || null,
    description || null, crimes || null, status || 'recherche',
    photo_url || null, added_by,
    last_known_address || null, latitude ?? null, longitude ?? null,
  ]);
  return result.rows[0];
};

export const update = async (id, { changes, effacer_photo, updated_by }, expectedVersion) => {
  const params = [id, expectedVersion];
  const assignments = [];

  for (const [column, value] of Object.entries(changes)) {
    params.push(value);
    assignments.push(`${column} = $${params.length}`);
  }

  params.push(Boolean(effacer_photo));
  assignments.push(`photo_url = CASE WHEN $${params.length} THEN NULL ELSE photo_url END`);
  params.push(updated_by);
  assignments.push(`updated_by = $${params.length}`);

  const result = await pool.query(`
    WITH original AS MATERIALIZED (
      SELECT status AS previous_status
      FROM criminal
      WHERE id = $1 AND version = $2
      FOR UPDATE
    )
    UPDATE criminal
    SET ${assignments.join(', ')}
    WHERE id = $1 AND version = $2
    RETURNING *, (SELECT previous_status FROM original) AS previous_status
  `, params);
  return result.rows[0] || null;
};

export const updateStatus = async (id, status, expectedVersion, updated_by) => {
  const result = await pool.query(`
    WITH original AS MATERIALIZED (
      SELECT status AS previous_status
      FROM criminal
      WHERE id = $3 AND version = $4
      FOR UPDATE
    )
    UPDATE criminal
    SET status = $1, updated_by = $2
    WHERE id = $3 AND version = $4
    RETURNING *, (SELECT previous_status FROM original) AS previous_status
  `, [status, updated_by, id, expectedVersion]);
  return result.rows[0] || null;
};

export const setAddress = async (id, { last_known_address, latitude, longitude, updated_by }) => {
  const result = await pool.query(
    `UPDATE criminal
     SET last_known_address = $1, latitude = $2, longitude = $3, updated_by = $4
     WHERE id = $5
     RETURNING id`,
    [last_known_address || null, latitude ?? null, longitude ?? null, updated_by, id]
  );
  return result.rows[0] || null;
};

export const setPhoto = async (id, photo_url, updated_by) => {
  const result = await pool.query(
    'UPDATE criminal SET photo_url = $1, updated_by = $2 WHERE id = $3 RETURNING id',
    [photo_url, updated_by, id]
  );
  return result.rows[0] || null;
};

export const remove = async (id) => {
  const result = await pool.query(
    'DELETE FROM criminal WHERE id = $1 RETURNING id, status',
    [id]
  );
  return result.rows[0] || null;
};