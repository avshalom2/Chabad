import { writeFile } from 'node:fs/promises';
import { getPool } from '../src/lib/db.js';

const title = 'פרשת וישלח: כשהחסד מלמד אותנו ענווה';
const description = 'יעקב אבינו מלמד אותנו כיצד להודות על הטוב שקיבלנו, ומתוך הכרת הטוב להוסיף ענווה, רגישות וחסד לאחרים — ברוח תורת חב״ד.';
const content = `
<div class="article-content-box" style="--article-box-width:100%;--article-box-margin:0 0 30px;--article-box-padding:38px 30px;--article-box-radius:24px;--article-box-bg:linear-gradient(135deg,#5d1022 0%,#8b263d 58%,#b77942 100%);--article-box-color:#fff3e8;--article-box-title-color:#fff;--article-box-title-size:2rem;--article-box-shadow:0 18px 45px rgba(93,16,34,.2);">
<p><strong>כשהחסד מלמד אותנו ענווה</strong></p><p><strong>דבר תורה שבועי • פרשת וישלח</strong></p><p>הטוב שאנו מקבלים יכול להזכיר לנו כמה אנו אהובים — וגם לפתוח את הלב לראות את הזולת.</p></div>
<p>יעקב אבינו עומד לפני המפגש עם עשו אחיו. הוא נערך לקראתו, מתפלל ומבקש מה׳ הגנה. בתוך תפילתו הוא מביט לאחור על הדרך שעבר ואומר: <strong>״קטנתי מכל החסדים ומכל האמת אשר עשית את עבדך״</strong> (בראשית ל״ב, י״א).</p>
<p>יעקב יצא לדרכו לבדו, וכעת הוא שב עם משפחה ורכוש. הוא אינו מתייחס לכל אלה כמובנים מאליהם. דווקא ברגע של דאגה לקראת העתיד, הוא עוצר להכיר בחסדים שכבר קיבל.</p>
<h2>מה עושה לנו הטוב שקיבלנו?</h2>
<p>אדמו״ר הזקן, מייסד חסידות חב״ד, מסביר באיגרת הקודש את דברי יעקב בדרך מאירה: החסדים עצמם הם שעוררו בו תחושת ענווה. כאשר אדם מזהה בטוב שבחייו ביטוי לקרבת ה׳ אליו, הוא נעשה קשוב יותר ומרגיש אחריות גדולה יותר לאופן שבו ישתמש במתנות שקיבל.</p>
<p>ענווה כזו אינה מחייבת אותנו להתעלם מכוחותינו. להפך: אפשר להכיר ביכולות שלנו ולהשתמש בהן בביטחון, ובו בזמן לזכור שהן ניתנו לנו כדי להוסיף טוב בעולם.</p>
<blockquote>״קטנתי מכל החסדים״ — ההכרה בחסד יכולה להפוך את הלב לפתוח יותר, אסיר תודה יותר ורגיש יותר לאחרים.</blockquote>
<h2>להפוך הכרת תודה למעשה</h2>
<p>ברוח ביאורו של אדמו״ר הזקן, הכרת הטוב אינה נשארת רק מחשבה פנימית. היא יכולה להשפיע על הדיבור ועל היחס שלנו לסובבים אותנו: להקשיב בסבלנות, להושיט יד למי שזקוק לעזרה ולחלוק מן הטוב שבו התברכנו.</p>
<p>אולי יש לנו זמן פנוי, יכולת מקצועית, בית חם או מילה טובה. כל אחד מאלה יכול להפוך להזדמנות לחסד. גם מעשה קטן, שנעשה בתשומת לב אמיתית, עשוי להאיר את יומו של אדם אחר.</p>
<div class="article-content-box" style="--article-box-width:100%;--article-box-margin:30px 0;--article-box-padding:24px 26px;--article-box-radius:16px;--article-box-bg:#f7eee7;--article-box-title-color:#6e1729;--article-box-align:right;--article-box-shadow:none;border-right:5px solid #9b5a35;"><p><strong>נקודה לקחת לשבת</strong></p><p>נבחר דבר אחד טוב שקיבלנו השבוע, נודה עליו לה׳ ונחשוב כיצד אפשר לחלוק מעט ממנו עם מישהו אחר.</p></div>
<h2>שאלה לשולחן השבת</h2><p>על איזה חסד קטן או גדול אנחנו רוצים להודות השבוע, ואיך הוא יכול לעזור לנו להוסיף טוב בבית או בקהילה?</p>
<p>שבת שלום ומבורכת!</p>
<p><small>מבוסס על <a href="https://he.chabad.org/library/article_cdo/aid/535938" target="_blank" rel="noopener noreferrer">תניא, איגרת הקודש, סימן ב׳</a>, ועל <a href="https://he.chabad.org/library/article_cdo/aid/5989525" target="_blank" rel="noopener noreferrer">מאמר הרבי לפרשת וישלח: ״קטנתי מכל החסדים״</a>.</small></p>`;

const pool = await getPool();
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const existing = await client.query('SELECT * FROM articles WHERE id = $1 FOR UPDATE', [948]);
  const article = existing.rows[0];
  if (!article || article.slug !== 'parashat-vaetchanan-listening-with-the-heart') throw new Error('Unexpected article; no changes made');
  await writeFile('tmp/weekly-torah-948-before-vayishlach-2026.json', JSON.stringify(article, null, 2), 'utf8');
  const result = await client.query('UPDATE articles SET title=$1, excerpt=$2, short_description=$2, content=$3, updated_at=NOW() WHERE id=$4 RETURNING id,title,slug,status', [title, description, content, 948]);
  await client.query('COMMIT');
  console.log(JSON.stringify(result.rows[0]));
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
