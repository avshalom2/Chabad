import { createHash } from 'node:crypto';
import { getPool } from './db.js';

function postgres() {
  return ['postgres', 'pg'].includes(process.env.DB_TYPE);
}

export function prayerImageKey(svg, font) {
  return createHash('sha256').update('prayer-image-png-v1\0').update(svg).update(font).digest('hex');
}

async function cachePool() {
  const pool = await getPool();
  const binaryType = postgres() ? 'BYTEA' : 'LONGBLOB';
  await pool.query(`CREATE TABLE IF NOT EXISTS prayer_image_cache (id SMALLINT PRIMARY KEY, content_key VARCHAR(64) NOT NULL, image_data ${binaryType} NOT NULL, updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  return pool;
}

export async function readPrayerImage(key) {
  try {
    const pool = await cachePool();
    const result = await pool.query(postgres()
      ? 'SELECT image_data FROM prayer_image_cache WHERE id = 1 AND content_key = $1'
      : 'SELECT image_data FROM prayer_image_cache WHERE id = 1 AND content_key = ?', [key]);
    const row = postgres() ? result.rows[0] : result[0][0];
    return row?.image_data ? Buffer.from(row.image_data) : null;
  } catch {
    console.error('Prayer image cache read failed');
    return null;
  }
}

export async function savePrayerImage(key, image) {
  try {
    const pool = await cachePool();
    const sql = postgres()
      ? `INSERT INTO prayer_image_cache (id, content_key, image_data, updated_at) VALUES (1, $1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (id) DO UPDATE SET content_key = EXCLUDED.content_key, image_data = EXCLUDED.image_data, updated_at = CURRENT_TIMESTAMP`
      : `INSERT INTO prayer_image_cache (id, content_key, image_data, updated_at) VALUES (1, ?, ?, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE content_key = VALUES(content_key), image_data = VALUES(image_data), updated_at = CURRENT_TIMESTAMP`;
    await pool.query(sql, [key, image]);
  } catch {
    // The image can still be delivered if the optional cache is unavailable.
    console.error('Prayer image cache write failed');
  }
}
