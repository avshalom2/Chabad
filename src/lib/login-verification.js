import { createHash, randomBytes, randomInt } from 'node:crypto';
import { getPool } from './db.js';
import { siteConfig } from './site-config.js';

const pg = () => ['postgres', 'pg'].includes(process.env.DB_TYPE);
const digest = (token, code) => createHash('sha256').update(`${token}:${code}`).digest('hex');
const challengeId = (token) => createHash('sha256').update(token).digest('hex');

export async function invalidateLoginChallenges(userId) {
  const pool = await getPool();
  await pool.query(pg() ? 'DELETE FROM login_verification_challenges WHERE user_id = $1' : 'DELETE FROM login_verification_challenges WHERE user_id = ?', [userId]);
}

export async function createLoginChallenge(user) {
  if (!process.env.RESEND_API_KEY) throw new Error('Email service is not configured');
  const pool = await getPool();
  const token = randomBytes(32).toString('hex');
  const code = String(randomInt(1000000)).padStart(6, '0');
  const expires = new Date(Date.now() + 10 * 60 * 1000);
  await pool.query(pg()
    ? 'DELETE FROM login_verification_challenges WHERE expires_at <= NOW() OR user_id = $1'
    : 'DELETE FROM login_verification_challenges WHERE expires_at <= NOW() OR user_id = ?', [user.id]);
  const sql = pg()
    ? 'INSERT INTO login_verification_challenges (id, user_id, code_hash, expires_at) VALUES ($1,$2,$3,$4)'
    : 'INSERT INTO login_verification_challenges (id, user_id, code_hash, expires_at) VALUES (?,?,?,?)';
  await pool.query(sql, [challengeId(token), user.id, digest(token, code), expires]);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Chabad Website <${siteConfig.contact.fromEmail}>`,
        to: [user.email],
        subject: 'קוד אימות לכניסה לממשק הניהול',
        text: `קוד האימות שלך הוא: ${code}\nהקוד תקף ל-10 דקות. אם לא ניסית להתחבר, התעלם מההודעה.`,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Email service returned ${response.status}`);
    return token;
  } catch (error) {
    await pool.query(pg() ? 'DELETE FROM login_verification_challenges WHERE id = $1' : 'DELETE FROM login_verification_challenges WHERE id = ?', [challengeId(token)]);
    throw error;
  }
}

export async function consumeLoginChallenge(token, code) {
  if (!/^[a-f0-9]{64}$/.test(token || '') || !/^\d{6}$/.test(code || '')) return null;
  const pool = await getPool();
  const id = challengeId(token);
  if (pg()) {
    const attempt = await pool.query('UPDATE login_verification_challenges SET attempts = attempts + 1 WHERE id = $1 AND expires_at > NOW() AND attempts < 5 RETURNING user_id', [id]);
    if (!attempt.rows.length) return null;
    const result = await pool.query('DELETE FROM login_verification_challenges WHERE id = $1 AND code_hash = $2 AND expires_at > NOW() AND attempts <= 5 RETURNING user_id', [id, digest(token, code)]);
    return result.rows[0]?.user_id || null;
  }
  const [attempt] = await pool.query('UPDATE login_verification_challenges SET attempts = attempts + 1 WHERE id = ? AND expires_at > NOW() AND attempts < 5', [id]);
  if (!attempt.affectedRows) return null;
  const [rows] = await pool.query('SELECT user_id FROM login_verification_challenges WHERE id = ? AND code_hash = ? AND expires_at > NOW() AND attempts <= 5', [id, digest(token, code)]);
  if (!rows.length) return null;
  const [deleted] = await pool.query('DELETE FROM login_verification_challenges WHERE id = ? AND code_hash = ? AND expires_at > NOW() AND attempts <= 5', [id, digest(token, code)]);
  return deleted.affectedRows ? rows[0].user_id : null;
}
