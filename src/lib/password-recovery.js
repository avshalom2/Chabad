import { createHash, randomBytes, randomInt } from 'node:crypto';
import { getPool } from './db.js';
import { getUserByEmail, hashPassword } from './users.js';
import { siteConfig } from './site-config.js';

const isPg = () => ['postgres', 'pg'].includes(process.env.DB_TYPE);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const challengeId = (token) => hash(`reset-id:${token}`);
const challengeCode = (token, code) => hash(`reset-code:${token}:${code}`);

export async function requestPasswordRecovery(email) {
  const token = randomBytes(32).toString('hex');
  if (!process.env.RESEND_API_KEY) throw new Error('Email service is not configured');
  const user = await getUserByEmail(email);
  if (!user) return token;
  const pool = await getPool();
  const code = String(randomInt(1000000)).padStart(6, '0');
  const expires = new Date(Date.now() + 10 * 60 * 1000);
  await pool.query(isPg()
    ? 'INSERT INTO login_verification_challenges (id, user_id, code_hash, expires_at) VALUES ($1,$2,$3,$4)'
    : 'INSERT INTO login_verification_challenges (id, user_id, code_hash, expires_at) VALUES (?,?,?,?)',
  [challengeId(token), user.id, challengeCode(token, code), expires]);
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `Chabad Website <${siteConfig.contact.fromEmail}>`, to: [user.email], subject: 'קוד לאיפוס סיסמה לממשק הניהול', text: `קוד איפוס הסיסמה שלך הוא: ${code}\nהקוד תקף ל-10 דקות. אם לא ביקשת לאפס סיסמה, התעלם מהודעה זו.` }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error('Reset email delivery failed');
  } catch {
    await pool.query(isPg() ? 'DELETE FROM login_verification_challenges WHERE id = $1' : 'DELETE FROM login_verification_challenges WHERE id = ?', [challengeId(token)]);
    console.error('Password recovery email delivery failed');
  }
  return token;
}

export async function completePasswordRecovery(token, code, password, options = {}) {
  if (!/^[a-f0-9]{64}$/.test(token || '') || !/^\d{6}$/.test(code || '')) return false;
  const pool = options.pool || await getPool();
  const pg = options.postgres ?? isPg();
  const connection = pg ? await pool.connect() : await pool.getConnection();
  let started = false;
  try {
    await connection.query(pg ? 'BEGIN' : 'START TRANSACTION');
    started = true;
    const result = await connection.query(`SELECT c.user_id, c.code_hash FROM login_verification_challenges c JOIN users u ON u.id = c.user_id WHERE c.id = ${pg ? '$1' : '?'} AND c.expires_at > NOW() AND c.attempts < 5 AND u.is_active = ${pg ? 'TRUE' : '1'} FOR UPDATE`, [challengeId(token)]);
    const row = pg ? result.rows[0] : result[0][0];
    if (!row) { await connection.query('ROLLBACK'); started = false; return false; }
    if (row.code_hash !== challengeCode(token, code)) {
      await connection.query(`UPDATE login_verification_challenges SET attempts = attempts + 1 WHERE id = ${pg ? '$1' : '?'}`, [challengeId(token)]);
      await connection.query('COMMIT'); started = false; return false;
    }
    await connection.query(pg ? 'UPDATE users SET password_hash = $1 WHERE id = $2' : 'UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), row.user_id]);
    await connection.query(`DELETE FROM login_verification_challenges WHERE user_id = ${pg ? '$1' : '?'}`, [row.user_id]);
    await connection.query(`DELETE FROM sessions WHERE user_id = ${pg ? '$1' : '?'}`, [row.user_id]);
    await connection.query('COMMIT'); started = false;
    return true;
  } catch (error) {
    if (started) await connection.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { connection.release(); }
}
