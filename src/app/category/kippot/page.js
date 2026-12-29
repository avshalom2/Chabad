import StoreTabs from "@/components/StoreTabs";
import Gallery from './Gallery';
import styles from './gallery.module.css';

export const metadata = { title: 'כיפות | חנות חב״ד הרצליה פיתוח' };

export default function Kippot() {
  return <main className={styles.page} dir="rtl">
    <StoreTabs active="kippot" />
    <h1>כיפות</h1>
    <Gallery />
  </main>;
}
