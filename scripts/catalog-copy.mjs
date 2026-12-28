import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const rows=JSON.parse(readFileSync('scripts/catalog-copy.json'));
assert.equal(new Set(rows.map(r=>r.slug)).size,98);
for(const row of rows) assert(row.body.includes(row.slug.slice(8).toUpperCase()) && !row.slug.endsWith('24181'));
if(process.env.VERCEL_ENV!=='production')process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const db=await pool.connect();
try {
 await db.query('BEGIN');
 const result=await db.query(`UPDATE articles a SET title=d.title,short_description=d.description,content=d.body,updated_at=now()
 FROM jsonb_to_recordset($1::jsonb) AS d(slug text,old text,title text,description text,body text)
 WHERE a.category_id IN (18,19,20) AND a.status='published' AND a.slug=d.slug AND a.title=d.old
 AND strpos(a.content,upper(substr(a.slug,9)))>0 AND a.content NOT LIKE '%<img%'
 RETURNING a.slug`,[JSON.stringify(rows)]);
 const check=await db.query(`SELECT a.slug FROM articles a JOIN jsonb_to_recordset($1::jsonb) AS d(slug text,title text,description text,body text)
 ON a.slug=d.slug AND a.title=d.title AND a.content=d.body AND a.short_description=d.description`,[JSON.stringify(rows)]);
 assert.equal(check.rowCount,98);
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
