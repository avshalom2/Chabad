import productStyles from './products.module.css';
import StoreTabs from "@/components/StoreTabs";
import { getCurrentUserSession } from '@/lib/auth-session';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { getArticlesByCategorySlug, getParentCategoryOverview } from '@/lib/articles.js';
import { getSiblingCategories, storeNavigation } from '@/lib/categories.js';
import CategoryContent from './CategoryContent.js';
import styles from './category.module.css';

function categoryHref(category) {
  const customUrl = typeof category?.custom_url === 'string' ? category.custom_url.trim() : '';
  if (!customUrl) return `/category/${category.slug}`;
  if (/^(https?:|mailto:|tel:|#|\/)/i.test(customUrl)) return customUrl;
  return `/${customUrl}`;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { category } = await getArticlesByCategorySlug(slug);
  if (!category) return { title: 'קטגוריה לא נמצאה' };
  return { title: category.name };
}

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const preview = query?.preview === '1' && Boolean(await getCurrentUserSession());
  const page = Number(query?.page || 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 100000) notFound();
  const { category, mainArticle, articles, total } = await getArticlesByCategorySlug(slug, { offset: (page - 1) * 20, preview });
  if (page > 1 && !articles.length) notFound();
  if (slug === 'tanya-yomi') {
    for (const article of articles) article.short_description_image_url ||= article.featured_image;
  }

  if (!category) notFound();

  const products = category.type_slug === 'products';
  const store = !preview && (products || slug === 'store') ? await storeNavigation() : null;
  const group = store?.subs.find(item => item.slug === slug);
  const destination = slug === 'store' ? store?.custom_url : group?.custom_url;
  if (destination && destination !== '/category/' + slug) redirect(destination);
  const siblings = store?.subs.find(item => item.id === category.parent_id)?.subs;
  const childCategories = products && category.parent_id ? await getSiblingCategories(category.id) : [];
  const count = total + (mainArticle ? 1 : 0);
  const customUrl = typeof category.custom_url === 'string' ? category.custom_url.trim() : '';
  if (customUrl && customUrl !== `/category/${category.slug}`) {
    redirect(categoryHref(category));
  }

  // For parent categories (no parent_id), fetch subcategory overview
  let subcategoryOverview = null;
  if (!category.parent_id) {
    subcategoryOverview = await getParentCategoryOverview(slug);
  }

  const siblingCategories = siblings ?? (category.parent_id
    ? await getSiblingCategories(category.parent_id)
    : []);

  const mezuzot = store?.subs.some(group => group.slug === 'tefillin-mezuzot' && group.id === category.parent_id);
  return (
    <div className={mezuzot ? styles.mezuzot + " " + productStyles.storeListing : styles.page}>
      {mezuzot ? <StoreTabs active="tefillin-mezuzot" /> : (
        <div className={styles.breadcrumb}>
        <Link href="/">ראשי</Link>
        {category.parentCategory && (
          <>
            <span> « </span>
            <Link href={categoryHref(category.parentCategory)}>
              {category.parentCategory.name}
            </Link>
          </>
        )}
        <span> « </span>
        <span>{category.name}</span>
      </div>
      )}
      {/* Category Header */}
      <div className={styles.categoryHeader}>
        <h1>{category.name}</h1>
        {category.description && (
          <p className={styles.categoryDesc}>{category.description}</p>
        )}
        <span className={styles.articleCount}>
          {slug === 'tanya-yomi'
            ? (count === 1 ? 'שיעור אחד' : `${count} שיעורים`)
            : `${count} ${category.type_slug === 'products' ? 'מוצרים' : category.type_slug === 'news' ? 'חדשות' : 'כתבות'}`}
        </span>
      </div>

      {siblingCategories.length > 1 && (
        <nav className={styles.siblingNav} aria-label="קטגוריות משנה">
          <div className={styles.siblingScroller}>
            {siblingCategories.map((sibling) => {
              const isActive = sibling.slug === category.slug;

              return (
                <Link
                  key={sibling.id}
                  href={categoryHref(sibling)}
                  scroll={!mezuzot}
                  className={`${styles.siblingPill} ${isActive ? styles.activeSiblingPill : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className={styles.siblingIcon} aria-hidden="true" />
                  <span>{sibling.name}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {preview && products && <p>תצוגה מקדימה למנהלים · כולל טיוטות</p>}
      {childCategories.length > 0 && <nav className={styles.siblingNav}>
        {childCategories.map(cat => <Link key={cat.id} className={styles.siblingPill} href={categoryHref(cat)}>{cat.name}</Link>)}
      </nav>}
      {/* Content - with column selector for products */}
      {(!childCategories.length || count > 0) && <CategoryContent category={category} mainArticle={page === 1 ? mainArticle : null} articles={articles} total={total} subcategoryOverview={subcategoryOverview} />}
      {(products || slug === 'tanya-yomi') && total > 20 && (
        <nav aria-label="עמודים" style={{display:'flex',gap:'2rem',justifyContent:'center'}}>
          {page > 1 && <Link href={`?page=${page - 1}${preview ? "&preview=1" : ""}`}>{products ? "הקודם" : "שיעורים חדשים יותר"}</Link>}
          {page * 20 < total && <Link href={`?page=${page + 1}${preview ? "&preview=1" : ""}`}>{products ? "הבא" : "שיעורים קודמים"}</Link>}
        </nav>
      )}
    </div>
  );
}
