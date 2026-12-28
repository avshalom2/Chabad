import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
if(process.env.VERCEL_ENV!=='production')process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const db=await pool.connect();
try{
 await db.query('BEGIN');
 const {rows}=await db.query("SELECT id,slug,title,content FROM articles WHERE category_id=18 AND slug ~ '^mezuzah-uk[0-9]+$' FOR UPDATE");
 assert.equal(rows.length,98);
 const images=[],updates=[];
 for(const a of rows){
   const sku=a.slug.slice(8).toUpperCase();
   const start=a.content.indexOf('<img src="/catalog/mezuzot/');
   if(start<0) continue;
   const pics=[...a.content.matchAll(/<img src="(\/catalog\/mezuzot\/UK\d+-\d+\.webp)"[^>]*>/g)];
   assert(pics.length>=2);
   assert.equal(a.content.slice(start).replace(/<img [^>]+>|<div [^>]+>|<\/div>/g,'').trim(),'');
   pics.forEach(([,url],i)=>{
     assert.equal(url,'/catalog/mezuzot/'+sku+'-'+i+'.webp');
     assert.equal(readFileSync('public'+url).toString('ascii',8,12),'WEBP');
     images.push({aid:a.id,url,alt:a.title,ord:i});
   });
   updates.push({aid:a.id,body:a.content.slice(0,start)});
 }
 if(images.length){
   assert.equal(images.length,349);
   await db.query('LOCK TABLE article_images IN SHARE ROW EXCLUSIVE MODE');
   await db.query(`INSERT INTO article_images(article_id,image_url,alt_text,display_order)
    SELECT aid,url,alt,ord FROM jsonb_to_recordset($1::jsonb) AS d(aid int,url text,alt text,ord int)
    WHERE NOT EXISTS(SELECT FROM article_images WHERE article_id=aid AND image_url=url)`,[JSON.stringify(images)]);
   const res=await db.query(`UPDATE articles a SET content=d.body,short_description_image=coalesce(nullif(a.short_description_image,''),i.id::text)
    FROM jsonb_to_recordset($1::jsonb) AS d(aid int,body text)
    JOIN article_images i ON i.article_id=d.aid AND i.display_order=0
    WHERE a.id=d.aid AND i.image_url=a.featured_image`,[JSON.stringify(updates)]);
   assert.equal(res.rowCount,98);
 }
 const check=await db.query(`SELECT a.id,i.image_url FROM articles a JOIN article_images i ON i.article_id=a.id
 WHERE a.category_id=18 AND i.image_url LIKE '/catalog/mezuzot/%' AND a.content NOT LIKE '%/catalog/mezuzot/%' AND a.short_description_image IS NOT NULL`);
 assert.equal(check.rowCount,349);
 assert.equal(new Set(check.rows.map(x=>x.id)).size,98);
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
