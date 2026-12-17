import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { completePasswordRecovery } from '../src/lib/password-recovery.js';
import { verifyPassword } from '../src/lib/users.js';

test('reset rejects invalid code, then changes password once and revokes sessions', async () => {
  const token = 'a'.repeat(64);
  const code = '123456';
  const digest = createHash('sha256').update(`reset-code:${token}:${code}`).digest('hex');
  let attempts = 0;
  let consumed = false;
  let revoked = false;
  let passwordHash;
  const connection = { async query(sql, values) {
    if (sql.startsWith('SELECT')) return { rows: consumed || attempts >= 5 ? [] : [{ user_id: 1, code_hash: digest }] };
    if (sql.startsWith('UPDATE login_verification')) attempts++;
    if (sql.startsWith('UPDATE users')) passwordHash = values[0];
    if (sql.startsWith('DELETE FROM login_verification')) consumed = true;
    if (sql.startsWith('DELETE FROM sessions')) revoked = true;
    return { rows: [] };
  }, release() {} };
  const options = { pool: { connect: async () => connection }, postgres: true };
  assert.equal(await completePasswordRecovery(token, '000000', 'new secure password', options), false);
  assert.equal(attempts, 1);
  assert.equal(await completePasswordRecovery(token, code, 'new secure password', options), true);
  assert.equal(await verifyPassword('new secure password', passwordHash), true);
  assert.equal(revoked, true);
  assert.equal(await completePasswordRecovery(token, code, 'another password', options), false);
});

test('reset blocks malformed tokens and exhausted attempts', async () => {
  assert.equal(await completePasswordRecovery('bad', '123456', 'new secure password'), false);
  const connection = { async query(sql) { return { rows: sql.startsWith('SELECT') ? [] : [] }; }, release() {} };
  assert.equal(await completePasswordRecovery('a'.repeat(64), '123456', 'new secure password', { pool: { connect: async () => connection }, postgres: true }), false);
});
