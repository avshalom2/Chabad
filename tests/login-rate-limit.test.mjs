import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

test('login attempts are limited consistently across case variations', async () => {
  const counts = new Map();
  const pool = { async query(sql, params = []) {
    if (sql.startsWith('DELETE')) return { rows: [] };
    const [key] = params;
    counts.set(key, (counts.get(key) || 0) + 1);
    return { rows: [{ attempts: counts.get(key) }] };
  } };
  process.env.DB_TYPE = 'postgres';
  mock.module('../src/lib/db.js', { namedExports: { getPool: async () => pool } });
  const { checkLoginRateLimit } = await import('../src/lib/login-rate-limit.js');
  for (let index = 0; index < 10; index++) assert.equal(await checkLoginRateLimit(index % 2 ? 'ADMIN@example.com' : 'admin@example.com'), true);
  assert.equal(await checkLoginRateLimit('admin@example.com'), false);
  assert.equal(await checkLoginRateLimit('other@example.com'), true);
});
