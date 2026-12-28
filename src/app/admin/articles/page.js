'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAdminFeedback } from '@/components/AdminFeedbackProvider.js';
import styles from './articles.module.css';

const CategoryIcon = ({ name }) => {
  const icons = {
    'חגים': '🎁', 'חדשות': '📰', 'שאלות ותשובות': '❓',
    'מוצרים': '🛍️', 'לקרוא וללמוד': '📖', 'מעגל החיים': '🔄',
    'על הרבי': '👤', 'לבית ולעסק': '🏠', 'חנות חב"ד': '🏪',
    'זיכוי הרבים': '⭐', 'פרויקטים מיוחדים': '🚀',
  };
  return <span className={styles.categoryIcon}>{icons[name] || '📄'}</span>;
};

function sortArticlesByManualOrder(items) {
  return [...items].sort((a, b) => {
    const aHasOrder = a.sort_order !== null && a.sort_order !== undefined;
    const bHasOrder = b.sort_order !== null && b.sort_order !== undefined;

    if (aHasOrder && bHasOrder) {
      const orderDiff = Number(a.sort_order) - Number(b.sort_order);
      if (orderDiff !== 0) return orderDiff;
    }

    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }

    return String(a.title || '').localeCompare(String(b.title || ''), 'he');
  });
}

const ArticleRow = ({ article }) => (
  <tr key={article.id} className={styles.tableRow}>
    <td>
      <div className={styles.titleCell}>
        <span className={styles.titleText}>{article.title}</span>
      </div>
    </td>
    <td>
      <span className={`${styles.status} ${article.status === 'published' ? styles.statusPublished : article.status === 'draft' ? styles.statusDraft : styles.statusArchived}`}>
        {article.status === 'published' ? 'מפורסם' : article.status === 'draft' ? 'טיוטה' : article.status}
      </span>
    </td>
    <td className={styles.centerCell}>{article.price ? `₪${parseFloat(article.price).toFixed(2)}` : '—'}</td>
    <td className={styles.centerCell}>
      <span className={article.is_purchasable ? styles.yes : styles.no}>
        {article.is_purchasable ? '✓' : '–'}
      </span>
    </td>
    <td className={styles.centerCell}>{article.is_purchasable && article.stock !== null ? article.stock : '—'}</td>
    <td className={styles.centerCell}>{article.published_at ? new Date(article.published_at).toLocaleDateString('he-IL') : '—'}</td>
    <td className={styles.actions}>
      <a href={`/admin/articles/${article.id}/edit`} className={styles.editBtn} title="עריכה">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
      </a>
      <a href={`/admin/articles/${article.id}/delete`} className={styles.deleteBtn} title="מחיקה">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
      </a>
    </td>
  </tr>
);

const ArticleTable = ({ articles }) => (
  <table className={styles.table}>
    <thead>
      <tr>
        <th>כותרת</th>
        <th>סטטוס</th>
        <th className={styles.centerCell}>מחיר</th>
        <th className={styles.centerCell}>למכירה</th>
        <th className={styles.centerCell}>מלאי</th>
        <th className={styles.centerCell}>פורסם</th>
        <th>פעולות</th>
      </tr>
    </thead>
    <tbody>
      {articles.map((article) => <ArticleRow key={article.id} article={article} />)}
    </tbody>
  </table>
);

export default function ArticlesPage() {
  const { confirm, notify } = useAdminFeedback();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchArticles() {
      try {
        const responses = await Promise.all(['/api/admin/articles', '/api/admin/categories'].map(url => fetch(url)));
        if (responses.some(res => !res.ok)) throw new Error();
        const [items, tree] = await Promise.all(responses.map(res => res.json()));
        setArticles(items);
        setCategories(tree.categories);
      } catch {
        setError('טעינת הכתבות והקטגוריות נכשלה. נסו לרענן את הדף.');
      } finally {
        setLoading(false);
      }
    }
    fetchArticles();
  }, []);

  const roots = useMemo(() => {
    const byCategory = new Map();
    for (const article of articles) {
      const key = String(article.category_id);
      if (!byCategory.has(key)) byCategory.set(key, []);
      byCategory.get(key).push(article);
    }
    function populate(nodes) {
      return nodes.map(({ id, name, children }) => ({
        id, name, children: populate(children),
        items: sortArticlesByManualOrder(byCategory.get(String(id)) || []),
      })).filter(node => node.items.length || node.children.length)
        .sort((a, b) => a.name.localeCompare(b.name, 'he'));
    }
    return populate(categories.filter(category => category.level === 0));
  }, [articles, categories]);

  function renderGroup({ id, name, items, children }, nested = false) {
    const open = Boolean(expandedGroups[id]);
    return (
      <div key={id} className={nested ? styles.nestedAccordionItem : `${styles.accordionItem} ${open ? styles.accordionItemOpen : ''}`}>
        <button type="button" aria-expanded={open}
          className={nested ? styles.nestedAccordionHeader : styles.accordionHeader}
          onClick={() => setExpandedGroups(prev => ({ ...prev, [id]: !prev[id] }))}>
          <span className={styles.accordionHeaderRight}>
            {!nested && <CategoryIcon name={name} />}
            <span className={nested ? styles.nestedAccordionTitle : styles.accordionTitle}>{name}</span>
          </span>
          <span className={`${styles.accordionChevron} ${open ? styles.chevronOpen : ''}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </span>
        </button>
        {open && (
          <div className={nested ? styles.nestedAccordionContent : styles.accordionContent}>
            {items.length > 0 && <div style={{ overflowX: 'auto' }}><ArticleTable articles={items} /></div>}
            {children.map(child => renderGroup(child, true))}
          </div>
        )}
      </div>
    );
  }

  async function handlePageClick(event) {
    const deleteLink = event.target.closest('a[href^="/admin/articles/"][href$="/delete"]');
    if (!deleteLink) return;

    event.preventDefault();

    const match = deleteLink.getAttribute('href').match(/\/admin\/articles\/(\d+)\/delete$/);
    const articleId = match?.[1];
    const article = articles.find((item) => String(item.id) === String(articleId));
    if (!articleId || !article) return;

    const confirmed = await confirm({
      title: 'Delete article?',
      description: article.title,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'danger',
    });
    if (!confirmed) return;

    setError('');

    try {
      const res = await fetch(`/api/admin/articles/${articleId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete article');
      }

      setArticles((current) => current.filter((item) => String(item.id) !== String(articleId)));
      notify({
        title: 'Article deleted',
        description: article.title,
        tone: 'success',
      });
    } catch (err) {
      setError(err.message || 'Failed to delete article');
      notify({
        title: 'Delete failed',
        description: err.message || 'Failed to delete article',
        tone: 'danger',
        autoClose: false,
      });
    }
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <p>טוען כתבות...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container} onClick={handlePageClick}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>כתבות</h1>
        <a href="/admin/articles/new" className={styles.addButton}>
          + הוספת כתבה
        </a>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {error && !articles.length ? null : articles.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📄</div>
          <p>אין כתבות עדיין.</p>
          <a href="/admin/articles/new" className={styles.addButton}>צור את הראשונה →</a>
        </div>
      ) : (
        <div className={styles.accordionView}>
          {roots.map(root => renderGroup(root))}
        </div>
      )}
    </div>
  );
}
