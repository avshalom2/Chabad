import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const list=JSON.parse(readFileSync('scripts/size-list.json'));
assert.equal(list.length,14);
const urls=list.flatMap(r=>r[3]);
assert.equal(new Set(urls).size,43);
if(process.env.VERCEL_ENV!=='production')process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const db=await pool.connect();
try{
 await db.query('BEGIN');
 await db.query('LOCK TABLE articles,article_images IN SHARE ROW EXCLUSIVE MODE');
 const {rows}=await db.query('SELECT id,slug,title,category_id FROM articles WHERE slug=ANY($1::text[])',[list.map(r=>r[0])]);
 if(rows.length){
   assert.equal(rows.length,14);
   for(const a of rows){
     const [,cat,title]=list.find(r=>r[0]===a.slug);
     assert.equal(a.category_id,cat);
     assert.equal(a.title,title);
     assert.match(title,/\b(10|25|30)\b/);
   }
   const ids=rows.map(a=>a.id);
   const galleries=await db.query('SELECT article_id,image_url FROM article_images WHERE article_id=ANY($1::int[])',[ids]);
   assert.equal(galleries.rowCount,43);
   for(const [slug,,,pics] of list){
     const id=rows.find(a=>a.slug===slug).id;
     assert.deepEqual(galleries.rows.filter(i=>i.article_id===id).map(i=>i.image_url).sort(),pics.sort());
   }
   assert.equal((await db.query(`SELECT 1 FROM articles a WHERE NOT (a.id=ANY($1::int[])) AND
    (EXISTS(SELECT FROM unnest($2::text[]) AS paths(path) WHERE strpos(a::text,path)>0)
    OR a.short_description_image IN (SELECT id::text FROM article_images WHERE article_id=ANY($1::int[])))`,[ids,urls])).rowCount,0);
   assert.equal((await db.query('DELETE FROM articles WHERE id=ANY($1::int[])',[ids])).rowCount,14);
 }
 assert.equal((await db.query('SELECT FROM article_images WHERE image_url=ANY($1::text[])',[urls])).rowCount,0);
 const remaining=await db.query("SELECT category_id,count(*)::int AS n FROM articles WHERE category_id IN (18,19,20) AND slug LIKE 'mezuzah-uk%' GROUP BY category_id ORDER BY category_id");
 assert.deepEqual(remaining.rows.map(x=>x.n),[89,5,5]);
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
