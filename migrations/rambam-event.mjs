// https://commons.wikimedia.org/wiki/File:Portrait_of_Moses_Maimonides_in_Thesaurus_antiquitatum_sacrarum.tif
import pool from '../src/lib/db.pg.js';

try {
  await pool.query(`INSERT INTO events (title, description, event_date, event_time, event_type, location, show_home, home_image)
    SELECT $1::varchar, $2::text, DATE '2026-12-30', TIME '16:34', 'other', 'משכית 22, הרצליה פיתוח', TRUE, '/rambam.jpg'
    WHERE NOT EXISTS (SELECT 1 FROM events WHERE event_date='2026-12-30' AND title=$1::varchar)`,
    ['התוועדות כ׳ בטבת', 'הילולת הרמב״ם · בין מנחה לערבית\n״ממשה עד משה לא קם כמשה״']);
} finally {
  await pool.end();
}
