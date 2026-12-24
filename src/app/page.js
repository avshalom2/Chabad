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

export const metadata = {
  title: 'בית חבד הרצליה פיתוח – משכית 22 | זמני תפילה ושיעורי תורה',
  description: 'בית חב״ד הרצליה פיתוח נמצא ברחוב משכית 22 באזור התעשייה. כאן תמצאו זמני תפילות, שעות פתיחה של חנות היודאיקה, שיעורי תורה, אירועים והוראות הגעה.',
  alternates: { canonical: origin + '/' },
};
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

  return (
    <main className={styles.main}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(homepageSchema(initialStoreHours)).replace(/</g, '\\u003c'),
      }} />
      {/* ACTIVE TEMPLATE (from hp_templates) */}
      {activeTemplate && activeTemplate.html ? (
        <TemplateRenderer initialPrayerSchedule={initialPrayerSchedule} initialStoreHours={initialStoreHours} html={activeTemplate.html} mobileControlOrder={mobileControlOrder} />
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
