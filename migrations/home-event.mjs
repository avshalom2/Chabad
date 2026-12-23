// Portrait: https://commons.wikimedia.org/wiki/File:Schneur_Zalman_of_Liadi.jpg
import pool from '../src/lib/db.pg.js';

const db = await pool.connect();
try {
  await db.query('BEGIN');
  await db.query('ALTER TABLE events ADD COLUMN IF NOT EXISTS show_home boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS home_image text');
  await db.query(`INSERT INTO events (title, description, event_date, event_time, event_type, location, show_home, home_image)
    SELECT $1::varchar, $2::text, DATE '2027-01-03', TIME '14:00', 'other', 'משכית 22, הרצליה פיתוח', TRUE, '/shneur-zalman.jpg'
    WHERE NOT EXISTS (SELECT 1 FROM events WHERE event_date='2027-01-03' AND title=$1::varchar)`,
    ['התוועדות כ״ד בטבת','יום ההילולא של אדמו״ר הזקן, רבי שניאור זלמן מלאדי, בעל התניא\nבהשתתפות משפיע אורח']);
  await db.query('COMMIT');
} catch (err) {
  await db.query('ROLLBACK');
  throw err;
} finally {
  db.release();
  await pool.end();
}
