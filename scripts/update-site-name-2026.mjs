import { writeFile } from 'node:fs/promises';
import { getPool } from '../src/lib/db.js';

const pool = await getPool();
const client = await pool.connect();
const oldName = 'בית חב״ד הרצליה פיתוח';
const newName = 'בית חב״ד אזור התעשייה הרצליה פיתוח';
try {
  await client.query('BEGIN');
  const current = await client.query('SELECT id, title, content FROM articles WHERE content LIKE $1 ORDER BY id FOR UPDATE', [`%${oldName}%`]);
  const expected = [903, 905, 907, 908, 959, 960];
  if (JSON.stringify(current.rows.map((row) => row.id)) !== JSON.stringify(expected)) throw new Error('Unexpected matching articles; no changes made');
  await writeFile('tmp/site-name-articles-before-2026.json', JSON.stringify(current.rows, null, 2), 'utf8');
  const updated = await client.query('UPDATE articles SET content = replace(content, $1, $2), updated_at = NOW() WHERE id = ANY($3::int[]) RETURNING id, title', [oldName, newName, expected]);
  if (updated.rowCount !== expected.length) throw new Error('Unexpected number of updated articles');
  await client.query('COMMIT');
  console.log(JSON.stringify(updated.rows));
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
