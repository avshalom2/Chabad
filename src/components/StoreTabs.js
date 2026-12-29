import Link from 'next/link';
import { sections } from '@/lib/garments';
import s from './StoreTabs.module.css';

const categories = { 'tefillin-mezuzot': 'מזוזות', kippot: 'כיפות', ...sections };

export default function StoreTabs({active}) {
  return <div role="navigation" aria-label="קטגוריות בחנות" className={s.tabs} dir="rtl">
    {Object.entries(categories).map(([slug, label]) =>
      <Link key={slug} href={slug === 'tefillin-mezuzot' ? '/category/plastic-mezuzot' : '/category/' + slug} scroll={false}
        aria-current={slug===(active==='tefillin-mezuzot'?'tefillin-mezuzot':active)?'true':undefined}>{label}</Link>)}
  </div>;
}
