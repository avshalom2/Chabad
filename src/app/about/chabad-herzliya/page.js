import Link from 'next/link';
import { homepageSchema, origin } from '@/lib/seo';
import { siteConfig } from '@/lib/site-config';
import { getInitialStoreHours } from '@/lib/store-hours-cache';
import { defaultStoreHours } from '@/lib/store-hours-defaults';
import { getInitialWeeklyPrayerSchedule } from '@/lib/weekly-prayers-cache';
import WeeklyPrayerScheduleProvider from '@/components/WeeklyPrayerScheduleProvider';
import WeeklyPrayerBox from '@/components/WeeklyPrayerBox';
import s from './about.module.css';

export const dynamic = 'force-dynamic';
const url = origin + '/about/chabad-herzliya';
const title = 'בית חב״ד הרצליה פיתוח | משכית 22 – תפילות, שיעורים ושירותי יהדות';
const description = 'הכירו את בית חב״ד באזור התעשייה בהרצליה פיתוח. זמני תפילה לשבוע הקרוב, שיעורי תורה ותניא, בדיקת תפילין ומזוזות, שעות חנות היודאיקה והוראות הגעה למשכית 22.';
export const metadata = {
  title, description, alternates: { canonical: url },
  openGraph: { title, description, url, locale: 'he_IL', type: 'website' },
  twitter: { card: 'summary', title, description },
};

const { address, phone, whatsappPhone } = siteConfig.contact;
const whatsapp = 'https://wa.me/' + whatsappPhone;
const services = [
  ['לימוד תורה וחסידות', 'יש לכם כמה דקות בהפסקה? בשיעור התניא היומי אפשר לצפות בסרטון ולעקוב אחרי הביאור לצד לשון התניא.', 'לתניא היומי', '/category/tanya-yomi'],
  ['תפילין ומזוזות', 'נכנסתם למשרד חדש או עברתם דירה? אפשר להתייעץ איתנו על קביעת מזוזות ולתאם בדיקת תפילין ומזוזות.', 'לפרטים על הבדיקה', '/articles/tefillin-mezuzot-services'],
  ['שבת וחגים', 'לקראת שבת אפשר לקרוא דבר תורה לפרשת השבוע ולשתף בשולחן השבת. לקראת החגים נשמח לספר לכם מה מתוכנן בבית חב״ד.', 'לדבר תורה שבועי', '/category/weekly-torah-portion'],
];

export default async function About() {
  const [schedule, hours] = await Promise.all([getInitialWeeklyPrayerSchedule(), getInitialStoreHours()]);
  const shop = {...defaultStoreHours, ...hours};
  const schema = homepageSchema(hours);
  schema['@graph'].push({
    '@type': 'AboutPage', '@id': url + '#page', url, name: title, description,
    inLanguage: 'he-IL', mainEntity: { '@id': origin + '/#chabad' },
  });
  const map = encodeURIComponent(address);
  return <main dir="rtl" className={s.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(schema).replace(/</g, '\\u003c')}} />
    <section className={s.hero}>
      <div className={s.wrap}>
        <div>
          <small>אודותינו · אזור התעשייה</small>
          <h1>בית חב״ד הרצליה פיתוח</h1>
          <p>בין פגישה לפגישה, בדרך לעבודה או בסוף היום, אתם מוזמנים להיכנס אלינו למשכית 22. אפשר להצטרף למניין, לשבת ללמוד יחד או פשוט להיכנס לשיחה.</p>
          <p>אנחנו כאן לתושבי הרצליה, לעובדים באזור התעשייה ולכל מי שמבקר בעיר. גם אם זו הפעם הראשונה שלכם בבית הכנסת, נשמח להכיר ולעזור לכם למצוא מקום וסידור.</p>
          <div className={s.actions}><a href="#prayers">זמני תפילה השבוע ↓</a><a href="#visit">איך מגיעים?</a></div>
        </div>
        <div className={s.sign} aria-hidden="true"><img src="/header-ufaratzta-mark.png" alt=""/>משכית<b>22</b>הרצליה פיתוח</div>
      </div>
    </section>
    <div className={s.wrap}>
      <div id="prayers" className={s.anchor}>
        <WeeklyPrayerScheduleProvider schedule={schedule}><WeeklyPrayerBox variant="classic"/></WeeklyPrayerScheduleProvider>
      </div>
      <section className={s.activities}>
        <small>בבית חב״ד ובבית שלכם</small>
        <h2>מה עושים אצלנו?</h2>
        <div className={s.cards}>{services.map(([name,text,label,href])=>
          <div key={href}><h3>{name}</h3><p>{text}</p><Link href={href}>{label} ←</Link></div>)}</div>
      </section>
      <section id="visit" className={s.visit}>
        <div><small>בואו לבקר</small><h2>{address}</h2>
          <p>בחנות היודאיקה בבית חב״ד תוכלו למצוא מזוזות, כיפות, טליתות וציציות. אפשר לברר מראש אם הדגם והמידה שאתם מחפשים זמינים.</p>
          <p><strong>שעות פתיחת החנות</strong><br/>{shop.days} · <bdi>{shop.hours}</bdi> {shop.badge}</p>
          <Link href="/category/store">לחנות חב״ד ←</Link>
          <div className={s.actions}><a href={'https://www.google.com/maps/search/?api=1&query='+map}>ניווט במפות ↗</a><a href={whatsapp}>שלחו הודעה בוואטסאפ</a></div>
          <a href={'tel:'+phone}><bdi>{phone}</bdi></a>
        </div>
        <iframe title="מפת הגעה לבית חב״ד הרצליה פיתוח" loading="lazy" src={'https://maps.google.com/maps?q='+map+'&z=16&output=embed'} />
      </section>
      <section className={s.faq}>
        <h2>לפני שמגיעים</h2>
        <details><summary>איפה נמצא בית חב״ד באזור התעשייה בהרצליה?</summary>אנחנו ברחוב משכית 22 בהרצליה פיתוח. אם אתם מגיעים בפעם הראשונה, אפשר לפתוח את <a href="#visit">מפת ההגעה</a> או להתקשר אלינו בדרך.</details>
        <details><summary>מתי מתקיימת תפילת מנחה?</summary>שעות המנחה משתנות לאורך השנה. בחרו את היום המתאים ב<a href="#prayers">לוח התפילות השבועי</a> ובדקו גם את המניין שלפני השקיעה.</details>
        <details><summary>איך מצטרפים לשיעור תורה בהרצליה?</summary>אפשר <a href={whatsapp}>לכתוב לנו</a> ולברר מתי מתקיים השיעור הקרוב במשכית. ללימוד מהבית היכנסו ל<Link href="/shiurim">ספריית השיעורים</Link>.</details>
        <details><summary>מה כדאי לברר לפני שמביאים תפילין או מזוזות לבדיקה?</summary>כתבו לנו מה תרצו לבדוק וכמה מזוזות יש לכם, כדי שנוכל לתאם את המסירה ואת מועד האיסוף. <Link href="/articles/tefillin-mezuzot-services">פרטים על השירות</Link></details>
      </section>
    </div>
  </main>;
}
