import ParshaReading from './ParshaReading';
import { syncedLesson } from '@/lib/tanya-sync';
import SyncedLesson from './SyncedLesson';
import LessonBody from './LessonBody';
import { notFound } from 'next/navigation';
import { lessonVideoId } from '@/lib/tanya';
import Link from 'next/link';
import { getArticleBySlug, getRelatedArticles } from '@/lib/articles';
import RelatedArticles from '@/components/RelatedArticles';
import ServiceArticleContent from '@/components/ServiceArticleContent';
import ContactForm from '@/components/ContactForm';
import { siteConfig } from '@/lib/site-config';
import styles from './article.module.css';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: 'כתבה לא נמצאה' };
  const description = article.short_description || article.excerpt || 'בית חב״ד אזור התעשייה הרצליה פיתוח – תוכן ופעילות לקהילה';
  const image = article.featured_image || '/header-chabad-wordmark.png';
  return {
    title: article.title,
    description,
    openGraph: { type: 'article', title: article.title, description, images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title: article.title, description, images: [image] },
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) notFound();

  if (article.is_free_html) {
    return <main dir="rtl" dangerouslySetInnerHTML={{ __html: article.content || '' }} />;
  }

  const related = await getRelatedArticles(article.category_id, article.id, 5);
  if (article.category_slug === 'weekly-torah-portion' && ['parashat-vayechi-blessing', 'parashat-vaetchanan-listening-with-the-heart'].includes(article.slug)) {
    return <ParshaReading article={article} related={related} />;
  }
  const isTanya = article.category_slug === 'tanya-yomi';
  const videoId = isTanya && lessonVideoId(article.content);
  const lesson = syncedLesson(videoId, article.content);
  const isPublicService = Number(article.category_id) === 8;
  const whatsappMessage = encodeURIComponent(`שלום, אשמח לקבל מידע נוסף בנושא: ${article.title}`);
  const whatsappHref = `https://wa.me/${siteConfig.contact.whatsappPhone}?text=${whatsappMessage}`;

  return (
    <main className={styles.container} dir="rtl">
      <div className={styles.layout}>
      <article className={styles.article}>

        {/* Breadcrumb */}
        <div className={styles.breadcrumb}>
          <Link href="/">ראשי</Link>
          <span> « </span>
          <Link href={`/category/${article.category_slug}`}>{article.category_name}</Link>
          <span> « </span>
          <span>{article.title}</span>
        </div>

        {/* Category Badge */}
        <div className={styles.categoryBadge}>{article.category_name}</div>

        {/* Title */}
        <h1 className={styles.title}>{article.title}</h1>

        {/* Short Description with Featured Image */}
        <div className={styles.descriptionSection}>
          <div className={styles.descriptionContent}>
            {/* Meta: Date */}
            {!isTanya && article.published_at && (
              <p className={styles.date}>
                {new Date(article.published_at).toLocaleDateString('he-IL', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            )}
          </div>

        </div>

        {lesson ? (
          <>
            <div className={styles.content} dangerouslySetInnerHTML={{ __html: article.content.split('</p>')[0] + '</p>' }} />
            <SyncedLesson key={videoId} videoId={videoId} title={article.title} {...lesson} />
            <div className={styles.content} dangerouslySetInnerHTML={{ __html: article.content.match(/<h2>לקחת איתנו[\s\S]*$/)?.[0] || '' }} />
          </>
        ) : videoId ? (
          <LessonBody videoId={videoId} title={article.title} html={article.content} />
        ) : article.content && (
          isPublicService ? <div className={styles.content}>
            <ServiceArticleContent content={article.content} slug={article.slug} />
          </div> : <div
            className={isTanya ? `${styles.content} ${styles.lesson}` : styles.content}
            dangerouslySetInnerHTML={{ __html: article.content }}
          />
        )}

        {article.show_contact_form && (
          <div className={styles.articleContactForm}>
            <ContactForm articleTitle={article.title} />
          </div>
        )}

        {article.show_whatsapp_button && (
          <div className={styles.articleWhatsApp}>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              יצירת קשר ב-WhatsApp
            </a>
          </div>
        )}

        {/* Author */}
        {article.author_name && (
          <div className={styles.author}>כתב: <strong>{article.author_name}</strong></div>
        )}

        {/* Back Link */}
        <div className={styles.backLink}>
          <Link href={`/category/${article.category_slug}`}>
            « חזרה ל{article.category_name}
          </Link>
        </div>
      </article>
      <RelatedArticles
        articles={related}
        categoryName={article.category_name}
        categorySlug={article.category_slug}
        serviceIcons={isPublicService}
      />
      </div>
    </main>
  );
}
