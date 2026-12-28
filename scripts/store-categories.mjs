import pool from '../src/lib/db.pg.js';
import assert from 'node:assert/strict';
if(process.env.VERCEL_ENV !== 'production') process.exit(0);
const db=await pool.connect();
try {
  await db.query('BEGIN');
  const parent=await db.query(`UPDATE categories SET name='מזוזות',updated_at=now()
    WHERE id=3 AND slug='tefillin-mezuzot' AND parent_id=2 AND name IN ('תפילין ומזוזות','מזוזות')
    AND EXISTS (SELECT 1 FROM categories WHERE id=2 AND slug='store')`);
  assert.equal(parent.rowCount,1);
  await db.query(`INSERT INTO categories(name,slug,parent_id,category_type_id,is_active,is_menu,sort_order,default_columns)
    SELECT 'מזוזות מפלסטיק','plastic-mezuzot',id,category_type_id,is_active,is_menu,0,default_columns
    FROM categories WHERE id=3 AND NOT EXISTS (SELECT 1 FROM categories WHERE slug='plastic-mezuzot')`);
  assert.equal((await db.query("SELECT id FROM categories WHERE slug='plastic-mezuzot' AND parent_id=3 AND name='מזוזות מפלסטיק'")).rowCount,1);
  await db.query('COMMIT');
} catch(e){await db.query('ROLLBACK');throw e}
finally{db.release();await pool.end()}
