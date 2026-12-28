import assert from 'node:assert/strict';
if(process.env.VERCEL_ENV!=='production')process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const link='<a href="/category/tefillin-mezuzot" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:22px;padding:18px 24px;background:#fff;border:1px solid var(--ts-line);border-inline-start:3px solid var(--ts-gold);border-radius:12px;color:var(--ts-wine)"><span>מחפשים בית מזוזה מפלסטיק, מעץ או מזכוכית?</span><strong style="text-decoration:underline;text-underline-offset:4px">לקטלוג בתי המזוזה ←</strong></a>';
const db=await pool.connect();
try{
 await db.query('BEGIN');
 const {rows:[a]}=await db.query("SELECT id,content FROM articles WHERE slug='tefillin-mezuzot-services' AND is_free_html FOR UPDATE");
 if(!a.content.includes('לקטלוג בתי המזוזה')){
   const pos=a.content.indexOf('</section><section class="ts-services ts-purchase"');
   assert(pos>0);
   await db.query('UPDATE articles SET content=$1,updated_at=now() WHERE id=$2',[a.content.slice(0,pos)+link+a.content.slice(pos),a.id]);
 }
 await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e} finally{db.release();await pool.end()}
