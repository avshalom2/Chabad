'use client';
import { createContext, useContext } from 'react';
import Link from 'next/link';
import styles from './WeeklyReading.module.css';

const Weekly = createContext(null);
export function WeeklyProvider({ item, children }) {
  return <Weekly.Provider value={item}>{children}</Weekly.Provider>;
}
export default function WeeklyReading() {
  const item = useContext(Weekly);
  if (!item) return null;
  const href = '/articles/' + item.slug;
  return <section className={styles.card} dir="rtl">
    {item.featured_image && <img alt="" src={item.featured_image} />}
    <div>
      <Link href="/category/weekly-torah-portion">דבר הרב לשבת · לכל הפרשות ←</Link>
      <h3><Link href={href}>{item.title}</Link></h3>
      <p>{item.short_description}</p>
      <Link href={href}>לקריאת דבר הרב לשבת ←</Link>
    </div>
  </section>;
}
