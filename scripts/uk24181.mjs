if(process.env.VERCEL_ENV !== 'production') process.exit(0);
const {default:pool}=await import('../src/lib/db.pg.js');
const title='בית מזוזה מזכוכית בעיצוב בועות – 12 ס״מ';
const description='בית מזוזה מזכוכית שקופה בעיצוב בועות, עם אות ש׳ כסופה ופקק סיליקון, במידה 12 ס״מ. לבירור מחיר וזמינות בוואטסאפ של חנות חב״ד הרצליה פיתוח, משכית 22.';
const content='<p>בועות קטנות בזכוכית השקופה משתקפות באור, וביניהן בולטת האות ש׳ בגוון כסף. פקק הסיליקון נשלף בקלות כשמגיע הזמן להוציא את הקלף לבדיקה.</p><ul style="padding-inline-start:1.25em;margin-block:16px"><li><strong>מידה</strong> – 12 ס״מ</li><li><strong>חומר</strong> – זכוכית שקופה</li><li><strong>עיצוב</strong> – בועות ואות ש׳ כסופה</li><li><strong>סגירה</strong> – פקק סיליקון</li></ul><p>מק״ט <bdi>UK24181</bdi></p>';
try {
 const result=await pool.query(`UPDATE articles SET title=$1,short_description=$2,content=$3,updated_at=now()
 WHERE slug='mezuzah-uk24181' AND category_id=20 AND status='published' AND title IN ($1,$4)`,
 [title,description,content,'מזוזה זכוכית 12 ס"מ "בועות" עם פקק סיליקון']);
 if(result.rowCount!==1) throw new Error('Check UK24181');
} finally {await pool.end()}
