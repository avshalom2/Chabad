import pool from '../src/lib/db.pg.js';
import assert from 'node:assert/strict';
if(process.env.VERCEL_ENV !== 'production') process.exit(0);
const expected = [1, 674, 675, 676, 677, 678, 679, 680, 681, 682, 683, 684, 685, 686, 687, 688, 689, 690, 691, 692, 693, 694, 695, 696, 697, 698, 699, 700, 701, 702, 703, 764, 765, 766, 767, 768, 769, 770, 771, 772, 773, 774, 775, 776, 777, 778, 779, 780, 781, 782, 783, 784, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795, 796, 797, 798, 799, 800, 801, 802, 803, 804, 805, 806, 807, 808, 809, 810, 811, 812, 813, 814, 815, 816, 817, 818, 819, 820, 821, 822, 823, 854, 855, 856, 857, 858, 859, 860, 861, 862, 863, 864, 865, 866, 867, 868, 869, 870, 871, 872, 873, 874, 875, 876, 877, 878, 879, 880, 881, 882, 883];
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query("SET LOCAL lock_timeout='4s'");
  await client.query('LOCK TABLE articles IN SHARE ROW EXCLUSIVE MODE');
  const categories = await client.query("SELECT id,slug FROM categories WHERE (id=2 AND slug='store') OR parent_id=2 ORDER BY id FOR SHARE");
  assert.deepEqual(categories.rows.map(c=>c.slug),['store','tefillin-mezuzot','books2','udiika']);
  const query='SELECT id,category_id,status FROM articles WHERE category_id IN (2,3,4,83) ORDER BY id';
  const {rows}=await client.query(query);
  if(rows.length){
    assert.deepEqual(rows.filter(r=>r.status==='published').map(r=>Number(r.id)),expected);
    const refs=await client.query("SELECT conrelid::regclass::text AS tbl FROM pg_constraint WHERE confrelid='articles'::regclass AND confdeltype IN ('c','n','d')");
    for(const {tbl} of refs.rows) assert(!/order|payment|invoice/i.test(tbl));
    const deleted=await client.query('DELETE FROM articles WHERE category_id IN (2,3,4,83) AND id=ANY($1::int[])',[rows.map(r=>r.id)]);
    assert.equal(deleted.rowCount,rows.length);
    assert.equal((await client.query(query)).rowCount,0);
    console.log('Store rows removed',deleted.rowCount);
  }
  await client.query('COMMIT');
} catch(e){await client.query('ROLLBACK');throw e}
finally {client.release();await pool.end()}
