import { createHash, randomInt } from 'node:crypto';
import { getPool } from './db.js';

export async function checkLoginRateLimit(email) {
  const pool = await getPool();
  const key = createHash('sha256').update(`login:${email.toLowerCase()}`).digest('hex');
  const postgres = ['postgres', 'pg'].includes(process.env.DB_TYPE);
  if (randomInt(100) === 0) await pool.query('DELETE FROM login_rate_limits WHERE expires_at <= NOW()');
  if (postgres) {
    const result = await pool.query(`INSERT INTO login_rate_limits (key_hash, attempts, expires_at)
      VALUES ($1, 1, NOW() + INTERVAL '15 minutes')
      ON CONFLICT (key_hash) DO UPDATE SET
        attempts = CASE WHEN login_rate_limits.expires_at <= NOW() THEN 1 ELSE login_rate_limits.attempts + 1 END,
        expires_at = CASE WHEN login_rate_limits.expires_at <= NOW() THEN NOW() + INTERVAL '15 minutes' ELSE login_rate_limits.expires_at END
      RETURNING attempts`, [key]);
    return result.rows[0].attempts <= 10;
  }
  await pool.query(`INSERT INTO login_rate_limits (key_hash, attempts, expires_at)
    VALUES (?, 1, DATE_ADD(NOW(), INTERVAL 15 MINUTE))
    ON DUPLICATE KEY UPDATE
      attempts = IF(expires_at <= NOW(), 1, attempts + 1),
      expires_at = IF(expires_at <= NOW(), DATE_ADD(NOW(), INTERVAL 15 MINUTE), expires_at)`, [key]);
  const [rows] = await pool.query('SELECT attempts FROM login_rate_limits WHERE key_hash = ?', [key]);
  return rows[0].attempts <= 10;
}
