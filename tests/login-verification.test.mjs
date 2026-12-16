import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

test('login code is required, expires after five attempts and cannot be reused', async () => {
  const challenges = new Map();
  const pool = { async query(sql, params) {
    const [id, value, hash, expires] = params;
    if (sql.startsWith('INSERT')) {
      challenges.set(id, { userId: value, hash, expires, attempts: 0 });
      return { rows: [] };
    }
    const challenge = challenges.get(id);
    if (sql.startsWith('UPDATE')) {
      if (!challenge || challenge.expires <= new Date() || challenge.attempts >= 5) return { rows: [] };
      challenge.attempts++;
      return { rows: [{ user_id: challenge.userId }] };
    }
    if (sql.startsWith('DELETE') && sql.includes('RETURNING')) {
      if (!challenge || challenge.hash !== value || challenge.expires <= new Date() || challenge.attempts > 5) return { rows: [] };
      challenges.delete(id);
      return { rows: [{ user_id: challenge.userId }] };
    }
    challenges.delete(id);
    return { rows: [] };
  } };
  mock.module('../src/lib/db.js', { namedExports: { getPool: async () => pool } });
  mock.module('../src/lib/site-config.js', { namedExports: { siteConfig: { contact: { fromEmail: 'sender@example.org' } } } });
  process.env.DB_TYPE = 'postgres';
  process.env.RESEND_API_KEY = 'test-key';
  let sentCode;
  mock.method(globalThis, 'fetch', async (_url, options) => {
    sentCode = JSON.parse(options.body).text.match(/\d{6}/)[0];
    return { ok: true };
  });
  const { createLoginChallenge, consumeLoginChallenge } = await import('../src/lib/login-verification.js');
  const token = await createLoginChallenge({ id: 42, email: 'user@example.org' });
  const incorrect = sentCode === '000000' ? '000001' : '000000';
  assert.equal(await consumeLoginChallenge(token, incorrect), null);
  assert.equal(await consumeLoginChallenge(token, sentCode), 42);
  assert.equal(await consumeLoginChallenge(token, sentCode), null);

  const lockedToken = await createLoginChallenge({ id: 42, email: 'user@example.org' });
  const wrong = sentCode === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal(await consumeLoginChallenge(lockedToken, wrong), null);
  assert.equal(await consumeLoginChallenge(lockedToken, sentCode), null);

  const expiredToken = await createLoginChallenge({ id: 42, email: 'user@example.org' });
  challenges.get(createHash('sha256').update(expiredToken).digest('hex')).expires = new Date(0);
  assert.equal(await consumeLoginChallenge(expiredToken, sentCode), null);
  mock.restoreAll();
});
