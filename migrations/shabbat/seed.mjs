// Run once against the site's PostgreSQL database. Existing articles are never overwritten.
import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./shemot.html', import.meta.url), 'utf8');
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('weekly-torah-portion'))");
  const {rows:[category]} = await client.query("SELECT id FROM categories WHERE slug='weekly-torah-portion' AND is_active AND is_menu");
  if (!category) throw new Error('Unexpected weekly category');
  await client.query("UPDATE categories SET name='דבר הרב לשבת – פרשת השבוע' WHERE id=$1 AND name='דבר תורה שבועי / פרשת השבוע'",[category.id]);
  await client.query(`
    INSERT INTO articles (title,slug,short_description,content,category_id,featured_image,status,published_at,template,is_main_article,article_type,is_free_html,show_contact_form,show_whatsapp_button,is_purchasable)
    SELECT 'פרשת שמות: כשסופרים יהלומים לא מתעייפים','parashat-shemot-diamonds',
      'מה גרם לבחור לקום באמצע הסיפור על חלוקת הדולרים אצל הרבי? הרב מנחם מיידנצ׳יק על הכוכבים, על שמות ועל מה שרק אתם יכולים לעשות.',
      $1,$2,'/shemot-diamonds.jpg','published',NOW(),'standard',false,'article',false,false,false,false
    WHERE NOT EXISTS (SELECT 1 FROM articles WHERE slug='parashat-shemot-diamonds')`,[content,category.id]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
  await pool.end();
}
