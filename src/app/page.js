import { WeeklyProvider } from '@/components/WeeklyReading';
import pool from '@/lib/db.pg';
import { homepageSchema, origin } from '@/lib/seo';
import { getInitialStoreHours } from '@/lib/store-hours-cache';
import { getInitialWeeklyPrayerSchedule } from '@/lib/weekly-prayers-cache';
import styles from './page.module.css';
import ShabbatCompactBox from '@/components/ShabbatCompactBox';
import EventsBox from '@/components/EventsBox';
import BannerSlotRenderer from '@/components/BannerSlotRenderer';
import TemplateRenderer from '@/components/TemplateRenderer';
import DynamicPageRenderer from '@/components/DynamicPageRenderer';
import { getSettings } from '@/lib/settings';
import { getActiveTemplateForDisplay } from '@/lib/hp-templates';

export const metadata = { alternates: { canonical: origin + '/' } };
export const dynamic = 'force-dynamic';
export const viewport = { colorScheme: 'light dark' };

export default async function MainPage() {
  let homepageContent = '';
  let activeTemplate = null;
  let mobileControlOrder = [];
  
  // Try to get the active HP template first
  try {
    activeTemplate = await getActiveTemplateForDisplay();
  } catch (err) {
    console.error('Error fetching active template:', {
      message: err?.message || 'Unknown error',
      stack: err?.stack,
      error: err
    });
    // Continue with fallback - don't re-throw
  }

  // Fall back to legacy settings-based content if no active template
  if (!activeTemplate) {
    try {
      const settings = await getSettings(['homepage_content']);
      if (settings.homepage_content && typeof settings.homepage_content === 'string') {
        homepageContent = settings.homepage_content;
      }
    } catch (err) {
      console.warn('Settings fetch failed (may be normal if table does not exist):', err?.message);
      // table may not exist yet, fall through to default layout
    }
  }

  const storeHoursPromise = activeTemplate?.html ? getInitialStoreHours() : Promise.resolve(undefined);
  const prayerSchedulePromise = activeTemplate?.html ? getInitialWeeklyPrayerSchedule() : Promise.resolve(undefined);

  try {
    const settings = await getSettings(['control_mobile_order']);
    if (Array.isArray(settings.control_mobile_order)) {
      mobileControlOrder = settings.control_mobile_order;
    }
  } catch (err) {
    console.warn('Mobile control order setting fetch failed:', err?.message);
  }

  if (Array.isArray(activeTemplate?.mobileControlOrder)) {
    mobileControlOrder = activeTemplate.mobileControlOrder;
  }

  const [initialPrayerSchedule, initialStoreHours] = await Promise.all([prayerSchedulePromise, storeHoursPromise]);

  const weekly = await pool.query(`SELECT a.title,a.slug,a.short_description,a.featured_image FROM articles a JOIN categories c ON a.category_id=c.id WHERE c.slug='weekly-torah-portion' AND c.is_active AND a.status='published' AND a.published_at <= NOW() ORDER BY a.published_at DESC,a.id DESC LIMIT 1`).then(result => result.rows[0]).catch(error => { console.warn("Weekly reading unavailable",error.message); return null; });
  return (
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(homepageSchema(initialStoreHours)).replace(/</g, '\\u003c'),
      }} />
      {/* ACTIVE TEMPLATE (from hp_templates) */}
      {activeTemplate && activeTemplate.html ? (
        <WeeklyProvider item={weekly}><TemplateRenderer initialPrayerSchedule={initialPrayerSchedule} initialStoreHours={initialStoreHours} html={activeTemplate.html} mobileControlOrder={mobileControlOrder} /></WeeklyProvider>
      ) : (
        /* LEGACY DYNAMIC PAGE CONTENT (from PageBuilder) */
        homepageContent ? (
          <DynamicPageRenderer html={homepageContent} mobileControlOrder={mobileControlOrder} />
        ) : (
          /* DEFAULT LAYOUT - BANNER SLOT + EVENTS & SHABBAT */
          <>
            <section className={styles.contentRow}>
              <BannerSlotRenderer slotSlug="homepage-1" />
            </section>
            
            <section className={styles.contentRow}>
              <div className={styles.boxesGrid}>
                <EventsBox />
                <ShabbatCompactBox />
              </div>
            </section>
          </>
        )
      )}

    </main>
  );
}
