import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
const slugs = ['wood','glass','mezuzot'].flatMap(dir => readdirSync('public/catalog/'+dir)
  .filter(name => /^UK\d+-0\.webp$/.test(name)).map(name => 'mezuzah-'+name.split('-')[0].toLowerCase()));
assert.equal(new Set(slugs).size,99);
if(process.env.VERCEL_ENV !== 'production') process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const db=await pool.connect();
try {
  await db.query('BEGIN');
  const {rows}=await db.query(`SELECT a.id FROM articles a JOIN categories c ON a.category_id=c.id
    WHERE c.parent_id=3 AND c.slug IN ('plastic-mezuzot','wood-mezuzot','glass-mezuzot')
    AND a.slug=ANY($1::text[]) AND a.status IN ('draft','published') AND NOT a.is_purchasable
    AND EXISTS(SELECT FROM article_images i WHERE i.article_id=a.id AND i.id::text=a.short_description_image)
    FOR UPDATE OF a`,[slugs]);
  assert.equal(rows.length,99);
  await db.query("UPDATE articles SET status='published',published_at=now() WHERE id=ANY($1::int[]) AND status='draft'",[rows.map(r=>r.id)]);
  await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
