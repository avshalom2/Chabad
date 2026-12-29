import { sections, garments } from '@/lib/garments';
import { getPool } from '@/lib/db';
import { origin } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const pool = await getPool();
  const result = await pool.query(`
    SELECT 'articles' AS section, a.slug FROM articles a
    JOIN categories c ON a.category_id = c.id
    WHERE a.status = 'published' AND c.is_active = TRUE
    UNION
    SELECT 'category', slug FROM categories
    WHERE is_active = TRUE AND COALESCE(custom_url, '') = ''
  `);
  const paths = ['/', '/shiurim', '/contact', '/donate', '/shabbat-times', '/category/kippot', '/about/chabad-herzliya'];
  paths.push(...Object.keys(sections).map(s => "/category/" + s), ...garments.map(p => "/shop/" + p.code));
  for (const { section, slug } of result.rows ?? result[0]) {
    if (slug && !/[/?#]/.test(slug)) paths.push('/' + section + '/' + encodeURIComponent(slug));
  }
  return paths.map(path => ({ url: origin + path }));
}
