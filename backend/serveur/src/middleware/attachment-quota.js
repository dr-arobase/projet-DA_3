import { pool } from '../config/db.js';

const MAX_DAILY_UPLOADS = 50;
const MAX_DAILY_BYTES = 200 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;

const RESERVE_QUOTA = `
  INSERT INTO attachment_upload_quota (user_id, window_start, upload_count, uploaded_bytes)
  VALUES ($1, $2, 1, $3)
  ON CONFLICT (user_id, window_start) DO UPDATE SET
    upload_count = attachment_upload_quota.upload_count + 1,
    uploaded_bytes = attachment_upload_quota.uploaded_bytes + EXCLUDED.uploaded_bytes
  WHERE attachment_upload_quota.upload_count < $4
    AND attachment_upload_quota.uploaded_bytes + EXCLUDED.uploaded_bytes <= $5
  RETURNING user_id
`;

export async function reserveAttachmentQuota(userId, size, now = Date.now()) {
  const windowStart = Math.floor(now / DAY_MS);
  await pool.query('DELETE FROM attachment_upload_quota WHERE window_start < $1', [windowStart]);
  const { rows } = await pool.query(RESERVE_QUOTA, [
    userId, windowStart, size, MAX_DAILY_UPLOADS, MAX_DAILY_BYTES,
  ]);
  return rows.length > 0 ? { userId, windowStart, size } : null;
}

export async function releaseAttachmentQuota(reservation) {
  await pool.query(
    `UPDATE attachment_upload_quota
     SET upload_count = upload_count - 1, uploaded_bytes = uploaded_bytes - $3
     WHERE user_id = $1 AND window_start = $2 AND upload_count > 0 AND uploaded_bytes >= $3`,
    [reservation.userId, reservation.windowStart, reservation.size]
  );
  await pool.query(
    'DELETE FROM attachment_upload_quota WHERE user_id = $1 AND window_start = $2 AND upload_count = 0',
    [reservation.userId, reservation.windowStart]
  );
}
