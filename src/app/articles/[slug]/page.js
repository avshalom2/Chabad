import StoreTabs from "@/components/StoreTabs";
import ProductInquiry from '@/components/ProductInquiry';
import { productSku } from '@/lib/product-inquiry';
import { cache } from 'react';
import { getCurrentUserSession } from '@/lib/auth-session';
import { getCategories } from '@/lib/categories';
import { getArticleImages } from '@/lib/articles';
import ProductPhotos from '@/components/ProductPhotos';
import product from '@/components/ProductPhotos.module.css';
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

const visibleArticle = cache(async slug => {
  const article = await getArticleBySlug(slug);
  if (!article || (article.status !== 'published' && !await getCurrentUserSession())) return null;
  return article;
});

async function Product({ article, categories }) {
  const photos = await getArticleImages(article.id);
  const cover = photos.findIndex(photo => Number(photo.id) === Number(article.short_description_image));
  if (cover > 0) photos.unshift(...photos.splice(cover, 1));
  const path = [];
  const byId = new Map(categories.map(cat => [String(cat.id), cat]));
  let current = byId.get(String(article.category_id));
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = byId.get(String(current.parent_id));
  }
  const sku = productSku(article.slug);
  return <main dir="rtl" className={product.page}>
    <nav aria-label="נתיב המוצר">
      <Link href="/">ראשי</Link>
      {path.map(cat => <span key={cat.id}> / <Link href={`/category/${cat.slug}`}>{cat.name}</Link></span>)}
      <span> / {sku || article.title}</span>
    </nav>
    {path.some(cat => cat.slug === "tefillin-mezuzot") && <StoreTabs active="tefillin-mezuzot" />}
    <div className={product.layout}>
      <ProductPhotos photos={photos} title={article.title} />
      <section className={product.info}>
        {article.status !== 'published' && <strong>תצוגה מקדימה למנהלים</strong>}
        <h1>{article.title}</h1>
        {article.price != null && <strong>₪{Number(article.price).toFixed(2)}</strong>}
        <div dangerouslySetInnerHTML={{ __html: article.content }} />
        <ProductInquiry article={article} phone={siteConfig.contact.whatsappPhone} />
      </section>
    </div>
  </main>;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const article = await visibleArticle(slug);
  if (!article) return { title: 'כתבה לא נמצאה' };
  const description = article.short_description || article.excerpt || 'בית חב״ד אזור התעשייה הרצליה פיתוח – תוכן ופעילות לקהילה';
  const title = article.category_type === 'products' && productSku(article.slug)
    ? article.title.replace(' – ', ' ') + ' | חנות חב״ד הרצליה פיתוח'
    : article.title;
  const image = article.featured_image || '/header-chabad-wordmark.png';
  return {
    title,
    description,
    openGraph: { type: 'article', title, description, images: [{ url: image }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const article = await visibleArticle(slug);

  if (!article) notFound();

  if (article.is_free_html) {
    return <main dir="rtl" dangerouslySetInnerHTML={{ __html: article.content || '' }} />;
  }

  if (article.category_type === 'products') {
    return <Product article={article} categories={await getCategories({ activeOnly: false })} />;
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
