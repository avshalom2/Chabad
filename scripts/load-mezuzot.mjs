import {readFileSync,statSync} from 'node:fs';
import assert from 'node:assert/strict';
const rows=JSON.parse(readFileSync('scripts/mezuzot.json'));
assert.equal(new Set(rows.map(r=>r[1])).size,98);
for(const row of rows) for(const img of row[4]) assert(statSync('public'+img).size>0);
if(process.env.VERCEL_ENV!=='production') process.exit(0);
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const {default:pool}=await import("../src/lib/db.pg.js");
const db=await pool.connect();
try{
 await db.query('BEGIN');
 assert.equal((await db.query("SELECT id FROM categories WHERE id=18 AND parent_id=3 AND slug='plastic-mezuzot' FOR UPDATE")).rowCount,1);
 for(const [title,slug,desc,sku,pics] of rows){
   const photos=pics.map((src,i)=>'<img src="'+src+'" alt="'+esc(title)+' – '+(i+1)+'" loading="lazy" style="width:100%;height:auto;object-fit:contain;max-height:420px">');
   const content='<p>'+esc(desc)+'</p><p>מק״ט <bdi>'+sku+'</bdi></p>'+photos.shift()+'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px">'+photos.join('')+'</div>';
   await db.query(`INSERT INTO articles(title,slug,short_description,content,category_id,featured_image,status,template,is_main_article,article_type,is_free_html,show_contact_form,show_whatsapp_button,is_purchasable)
     SELECT $1,$2,$3,$4,18,$5,'draft','standard',false,'article',false,false,false,false
     WHERE NOT EXISTS(SELECT 1 FROM articles WHERE slug=$2)`,[title,slug,desc,content,pics[0]]);
 }
 const result=await db.query("SELECT slug FROM articles WHERE category_id=18 AND status='draft' AND NOT is_purchasable AND featured_image IS NOT NULL AND slug=ANY($1::text[])",[rows.map(r=>r[1])]);
 assert.equal(result.rowCount,98);
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e}
finally{db.release();await pool.end()}
