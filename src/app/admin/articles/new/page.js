'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ArticleBodyEditor from '@/components/ArticleBodyEditor.js';
import styles from './article-form.module.css';

export default function NewArticlePage() {
  const router = useRouter();
  const articleBodyRef = useRef(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    slug: '',
    short_description: '',
    content: '',
    category_id: '',
    featured_image: '',
    price: '',
    is_purchasable: false,
    stock: '',
    status: 'draft',
    template: 'standard',
    is_main_article: false,
    sort_order: '',
    article_type: 'article',
    is_free_html: false,
    show_contact_form: false,
    show_whatsapp_button: false,
  });

  // Load categories on mount
  useEffect(() => {
    fetch('/api/admin/categories')
      .then((r) => r.json())
      .then((catData) => setCategories(catData.categories || []))
      .catch((err) => console.error('Failed to load categories:', err));
  }, []);

  // Auto-generate slug from title
  function handleTitleChange(e) {
    const title = e.target.value;
    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    setForm((prev) => ({ ...prev, title, slug }));
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const articleHtml = articleBodyRef.current?.getHtml() || form.content;

      const res = await fetch('/api/admin/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          content: articleHtml,
          short_description: form.short_description || null,
          price: form.price ? parseFloat(form.price) : null,
          stock: form.stock ? parseInt(form.stock) : null,
          is_purchasable: form.is_purchasable ? 1 : 0,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create article');
        setLoading(false);
        return;
      }

      articleBodyRef.current?.clearDraft();
      router.push(`/admin/articles/${data.id}/edit`);
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <a href="/admin/articles" className={styles.backLink}>← חזור לכתבות</a>
        <h1>כתבה חדשה</h1>
      </div>

      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.error}>{error}</div>}

        {/* LEFT & RIGHT COLUMNS */}
        <div className={styles.mainLayout}>
          {/* LEFT COLUMN: Title, Slug, Category */}
          <div className={styles.leftColumn}>
            <div className={styles.formGroup}>
              <label htmlFor="title">כותרת *</label>
              <input
                id="title"
                name="title"
                type="text"
                value={form.title}
                onChange={handleTitleChange}
                placeholder="לדוגמה: הבנת התורה"
                required
                disabled={loading}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="slug">כתובת URL</label>
              <input
                id="slug"
                name="slug"
                type="text"
                value={form.slug}
                onChange={handleChange}
                placeholder="לדוגמה: tabernacles-holiday"
                disabled={loading}
              />
              <small>אופציונלי - נוצר באופן אוטומטי מהכותרת</small>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="category_id">קטגוריה *</label>
              <select
                id="category_id"
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                required
                disabled={loading}
              >
                <option value="">-- בחר קטגוריה --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.level > 0 && '\u00A0\u00A0'.repeat(cat.level) + '└ '}{cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* RIGHT COLUMN: Short Description & Options */}
          <div className={styles.rightColumn}>
            <div className={styles.formGroup}>
              <label htmlFor="short_description">תיאור קצר</label>
              <textarea
                id="short_description"
                name="short_description"
                value={form.short_description}
                onChange={handleChange}
                placeholder="תיאור קצר לכרטיסיות הכתבה"
                rows={5}
                disabled={loading}
              />
              <small>מוצג בכרטיסיות וקטגוריות</small>
            </div>

            <div className={styles.formGroup}>
              <label>העלאת תמונות</label>
              <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '0.5rem' }}>
                תוכן יהיה זמין להעלאת תמונות לאחר יצירת הכתבה
              </p>
            </div>

            {/* OPTIONS PANEL */}
            <div className={styles.optionsPanel}>
              <div className={styles.formGroup}>
                <label>סוג תוכן</label>
                <div className={styles.radioGroup}>
                  <label className={styles.radioLabel}>
                    <input
                      type="radio"
                      name="article_type"
                      value="article"
                      checked={form.article_type === 'article'}
                      onChange={handleChange}
                      disabled={loading}
                    />
                    כתבה
                  </label>
                  <label className={styles.radioLabel}>
                    <input
                      type="radio"
                      name="article_type"
                      value="gallery"
                      checked={form.article_type === 'gallery'}
                      onChange={handleChange}
                      disabled={loading}
                    />
                    גלריה
                  </label>
                </div>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="status">סטטוס</label>
                <select
                  id="status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="draft">טיוטה</option>
                  <option value="published">מפורסם</option>
                </select>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="template">תבנית</label>
                <select
                  id="template"
                  name="template"
                  value={form.template}
                  onChange={handleChange}
                  disabled={loading}
                >
                  <option value="standard">סטנדרטי</option>
                  <option value="featured-banner">בנר מדגם</option>
                </select>
                <small>סגנון התצוגה כשמסומן כראשי</small>
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="sort_order">Related articles sort order</label>
                <input
                  id="sort_order"
                  name="sort_order"
                  type="number"
                  min="1"
                  value={form.sort_order}
                  onChange={handleChange}
                  placeholder="Leave blank for alphabetic order"
                  disabled={loading}
                />
                <small>Lower numbers appear first in related articles. Blank items are sorted by title.</small>
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="is_purchasable"
                  name="is_purchasable"
                  type="checkbox"
                  checked={form.is_purchasable}
                  onChange={handleChange}
                  disabled={loading}
                />
                <label htmlFor="is_purchasable">ניתן לרכישה</label>
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="is_main_article"
                  name="is_main_article"
                  type="checkbox"
                  checked={form.is_main_article}
                  onChange={handleChange}
                  disabled={loading}
                />
                <label htmlFor="is_main_article">כתבה ראשית</label>
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="is_free_html"
                  name="is_free_html"
                  type="checkbox"
                  checked={form.is_free_html}
                  onChange={handleChange}
                  disabled={loading}
                />
                <label htmlFor="is_free_html">Free HTML body</label>
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="show_contact_form"
                  name="show_contact_form"
                  type="checkbox"
                  checked={form.show_contact_form}
                  onChange={handleChange}
                  disabled={loading}
                />
                <label htmlFor="show_contact_form">Add contact form under article</label>
              </div>

              <div className={styles.checkboxGroup}>
                <input
                  id="show_whatsapp_button"
                  name="show_whatsapp_button"
                  type="checkbox"
                  checked={form.show_whatsapp_button}
                  onChange={handleChange}
                  disabled={loading}
                />
                <label htmlFor="show_whatsapp_button">Add WhatsApp button under article</label>
              </div>

              {form.is_purchasable && (
                <>
                  <div className={styles.formGroup}>
                    <label htmlFor="price">מחיר ($)</label>
                    <input
                      id="price"
                      name="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.price}
                      onChange={handleChange}
                      placeholder="0.00"
                      disabled={loading}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="stock">מלאי</label>
                    <input
                      id="stock"
                      name="stock"
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={handleChange}
                      placeholder="השאר ריק"
                      disabled={loading}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.contentSection}>
          {categories.some(c => String(c.id) === String(form.category_id) && c.slug === 'tanya-yomi') && (
            <p>הוסיפו קישור לסרטון YouTube בגוף הכתבה. הסרטון הראשון יוצג בראש השיעור. סמנו את לשון התניא כציטוט ואת הביאור כפסקה רגילה.</p>
          )}
          <ArticleBodyEditor
            ref={articleBodyRef}
            initialHtml={form.content}
            storageKey="admin.article.new.body"
            disabled={loading}
            freeHtml={form.is_free_html}
          />
        </div>

        {/* FORM ACTIONS */}
        <div className={styles.formActions}>
          <a href="/admin/articles" className={styles.cancelBtn}>ביטול</a>
          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? 'שומר...' : 'צור כתבה'}
          </button>
        </div>
      </form>
    </div>
  );
}
