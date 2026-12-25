import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./vayechi.html', import.meta.url), 'utf8');
try {
  const result = await pool.query(`
    UPDATE articles SET title=$1, excerpt=$2, short_description=$2, content=$3, updated_at=NOW()
    WHERE slug='parashat-vayechi-blessing' AND title=$4
      AND category_id IN (SELECT id FROM categories WHERE slug='weekly-torah-portion')`, [
    'פרשת ויחי: מה פירוש לחיות באמת?',
    'כשהילד שקיבל ברכה נעשה בעצמו למברך, מי מברך עכשיו? מברכת יעקב לאפרים ומנשה אל סוד חיי הצדיק בספר התניא.',
    content, 'פרשת ויחי: איך ברכה לאחד הופכת לברכה לכולם?',
  ]);
  console.log('Vayechi articles updated', result.rowCount);
} finally {
  await pool.end();
}
