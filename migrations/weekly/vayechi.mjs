import { readFile } from 'node:fs/promises';
import pool from '../../src/lib/db.pg.js';

const content = await readFile(new URL('./vayechi.html', import.meta.url), 'utf8');
try {
  const result = await pool.query(`
    INSERT INTO articles (title, slug, excerpt, short_description, content, category_id,
      status, published_at, template, article_type, is_main_article, is_free_html,
      show_contact_form, show_whatsapp_button, is_purchasable)
    SELECT $1,$2,$3,$3,$4,id,'published',NOW(),'standard','article',false,false,false,false,false
    FROM categories WHERE slug='weekly-torah-portion' AND is_active
    ON CONFLICT (slug) DO NOTHING`, [
      'פרשת ויחי: איך ברכה לאחד הופכת לברכה לכולם?',
      'parashat-vayechi-blessing',
      'יעקב בירך את יהודה בגבורת אריה. מה קיבל נפתלי באותו רגע? מילה אחת בפסוק מלמדת אותנו מה אפשר לגלות בברכה של אחינו.',
      content,
    ]);
  console.log('Vayechi articles added', result.rowCount);
} finally {
  await pool.end();
}
