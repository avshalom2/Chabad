// Run once against the site's PostgreSQL database. Existing articles are never overwritten.
import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./13-tevet.html', import.meta.url), 'utf8');
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query("SELECT pg_advisory_xact_lock(hashtext('tanya-yomi'))");
  const {rows: [parent]} = await client.query(`
    SELECT p.id, c.category_type_id FROM categories p JOIN categories c ON c.parent_id=p.id
    WHERE p.slug='לימוד-ויהדות' AND c.slug='weekly-torah-portion'`);
  if (!parent) throw new Error('Learning category missing');
  await client.query(`
    INSERT INTO categories (name,slug,description,category_type_id,parent_id,is_menu,is_active,sort_order,default_columns)
    SELECT 'התניא היומי','tanya-yomi','לימוד בספר התניא עם הרב מנחם מיידנצ׳יק. בכל שיעור תמצאו את לשון התניא, ביאור וסרטון לצפייה.', $1,$2,true,true,30,2
    WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug='tanya-yomi')`, [parent.category_type_id,parent.id]);
  const {rows:[category]} = await client.query("SELECT id FROM categories WHERE slug='tanya-yomi' AND parent_id=$1 AND is_active AND is_menu",[parent.id]);
  if (!category) throw new Error('Unexpected Tanya category');
  await client.query(`
    INSERT INTO articles (title,slug,short_description,content,category_id,featured_image,status,published_at,template,is_main_article,article_type,is_free_html,show_contact_form,show_whatsapp_button,is_purchasable)
    SELECT 'המלחמה בין שתי הנפשות – ואיך מנצחים','tanya-13-tevet-5787',
      'י״ג בטבת תשפ״ז · פרק ט׳, חלק ב׳. שני מלכים נלחמים על עיר קטנה אחת. איך מגיעה אהבת ה׳ מהשכל אל הלב, ועד לרגליים שרצות למצווה?',
      $1,$2,'https://i.ytimg.com/vi/ScKwadBzjLU/hqdefault.jpg','published',NOW(),'standard',false,'article',false,false,false,false
    WHERE NOT EXISTS (SELECT 1 FROM articles WHERE slug='tanya-13-tevet-5787')`,[content,category.id]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
  await pool.end();
}
