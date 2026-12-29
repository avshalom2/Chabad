import Gallery from './Gallery';
import styles from './gallery.module.css';

export const metadata = { title: 'כיפות | חנות חב״ד הרצליה פיתוח' };

export default function Kippot() {
  return <main className={styles.page} dir="rtl">
    <nav><a href="/">דף הבית</a> / <a href="/category/store">חנות חב״ד</a> / כיפות</nav>
    <h1>כיפות</h1>
    <Gallery />
  </main>;
}
