// Run once against the site's PostgreSQL database. Existing articles are never overwritten.
import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./17-tevet.html', import.meta.url), 'utf8');
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('tanya-yomi'))");
  const {rows:[category]} = await client.query("SELECT id FROM categories WHERE slug='tanya-yomi' AND is_active AND is_menu");
  if (!category) throw new Error('Unexpected Tanya category');
  await client.query(`
    INSERT INTO articles (title,slug,short_description,content,category_id,featured_image,status,published_at,template,is_main_article,article_type,is_free_html,show_contact_form,show_whatsapp_button,is_purchasable)
    SELECT 'בני עלייה – בשביל מי אני עושה את המצווה?','tanya-17-tevet-5787',
      'י״ז בטבת תשפ״ז · פרק י׳, חלק ג׳. למה הצדיקים נקראים בני עלייה, ומה ההבדל בין הרצון להתקרב לה׳ לבין הרצון לעשות לו נחת רוח?',
      $1,$2,'https://i.ytimg.com/vi/O5apuEbvmgY/hqdefault.jpg','published',NOW(),'standard',false,'article',false,false,false,false
    WHERE NOT EXISTS (SELECT 1 FROM articles WHERE slug='tanya-17-tevet-5787')`,[content,category.id]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
  await pool.end();
}
