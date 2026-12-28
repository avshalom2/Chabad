import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync('scripts/glass.json'));
assert.equal(new Set(rows.map(r=>r[1])).size,5);
for(const [,slug,,sku,pics] of rows){
 assert.equal(slug,'mezuzah-'+sku.toLowerCase());
 assert.equal(pics.length,sku==='UK23802'?4:5);
 pics.forEach((p,i)=>{
   assert.equal(p,'/catalog/glass/'+sku+'-'+i+'.webp');
   assert.equal(readFileSync('public'+p).toString('ascii',8,12),'WEBP');
 });
}
if(process.env.VERCEL_ENV!=='production')process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const db=await pool.connect();
try{
 await db.query('BEGIN');
 assert.equal((await db.query("SELECT id FROM categories WHERE id=3 AND parent_id=2 AND name='מזוזות' FOR UPDATE")).rowCount,1);
 await db.query(`INSERT INTO categories(name,slug,parent_id,category_type_id,is_active,is_menu,sort_order,default_columns)
 SELECT 'מזוזות זכוכית','glass-mezuzot',parent_id,category_type_id,is_active,is_menu,sort_order+1,default_columns FROM categories
 WHERE slug='wood-mezuzot' AND parent_id=3 AND NOT EXISTS(SELECT FROM categories WHERE slug='glass-mezuzot')`);
 const {rows:[cat]}=await db.query("SELECT id FROM categories WHERE slug='glass-mezuzot' AND parent_id=3");
 for(const [title,slug,desc,sku,pics] of rows){
  const body='<p>'+desc.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p><p>מק״ט <bdi>'+sku+'</bdi></p>';
  const added=await db.query(`INSERT INTO articles(title,slug,short_description,content,category_id,featured_image,status,template,is_main_article,article_type,is_free_html,show_contact_form,show_whatsapp_button,is_purchasable,price,stock)
   VALUES($1,$2,$3,$4,$5,$6,'draft','standard',false,'article',false,false,false,false,NULL,NULL)
   ON CONFLICT (slug) DO NOTHING RETURNING id`,[title,slug,desc,body,cat.id,pics[0]]);
  if(!added.rowCount)continue;
  const id=added.rows[0].id;
  const images=await db.query(`INSERT INTO article_images(article_id,image_url,alt_text,display_order)
   SELECT $1,url,$2,idx-1 FROM unnest($3::text[]) WITH ORDINALITY AS pics(url,idx) RETURNING id,display_order`,[id,title,pics]);
  await db.query("UPDATE articles SET short_description_image=$1 WHERE id=$2",[images.rows.find(i=>Number(i.display_order)===0).id,id]);
 }
 const result=await db.query(`SELECT a.slug,i.image_url,i.display_order,a.short_description_image=i.id::text AS cover FROM articles a JOIN article_images i ON i.article_id=a.id
 WHERE a.category_id=$1 AND a.status='draft' AND NOT a.is_purchasable AND a.price IS NULL AND a.stock IS NULL AND a.content NOT LIKE '%<img%'`,[cat.id]);
 for(const [,slug,,,pics] of rows) pics.forEach((url,i)=>assert(result.rows.some(r=>r.slug===slug&&r.image_url===url&&Number(r.display_order)===i&&r.cover===(i===0))));
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
