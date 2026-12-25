import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./vayigash.html', import.meta.url), 'utf8');
try {
  const result = await pool.query(`
    UPDATE articles SET title=$1, excerpt=$2, short_description=$2, content=$3, updated_at=NOW()
    WHERE slug='parashat-vaetchanan-listening-with-the-heart' AND title=$4
      AND category_id IN (SELECT id FROM categories WHERE slug='weekly-torah-portion')`, [
    'פרשת ויגש: מה הופך אותנו לאחים?',
    'יהודה ניגש אל יוסף, ויוסף מבקש מאחיו להתקרב אליו. שתי תנועות של קרבה ומילה אחת מפרק ל״ב בתניא שמאירה את שתיהן.',
    content, 'פרשת ויגש: להתקרב, לקחת אחריות ולגלות אחדות',
  ]);
  console.log('Vayigash articles updated', result.rowCount);
} finally {
  await pool.end();
}
