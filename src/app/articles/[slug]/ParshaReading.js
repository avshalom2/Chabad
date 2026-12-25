import Link from 'next/link';
import styles from './parsha.module.css';

export default function ParshaReading({ article, related }) {
  const [portion, question] = article.title.split(/: (.+)/);
  const archive = '/category/' + article.category_slug;
  return <main dir="rtl" className={styles.paper}>
    <article>
      <header className={styles.hero}>
        <svg viewBox="0 0 480 300" aria-hidden="true" fill="none" stroke="currentColor">
          <circle cx="197" cy="144" r="82" fill="currentColor" fillOpacity=".1" />
          <circle cx="197" cy="144" r="91" strokeDasharray="1 5" />
          {Array.from({length: 16}, (_, i) => <path key={i}
            d={`M-5 ${115+i*10} C155 ${118+i*6} 165 ${260+i*3} 490 ${260+i*7}`} />)}
          {Array.from({length: 12}, (_, i) => <path key={i}
            d={`M-5 ${300+i*10} Q178 ${122+i*13} 490 ${155+i*6}`} />)}
        </svg>
        <div>
          <Link href={archive}>פרשת השבוע בראי החסידות</Link>
          <h1>{portion} <em>{question}</em></h1>
          <p>{article.short_description}</p>
        </div>
      </header>
      <div className={styles.reading} dangerouslySetInnerHTML={{__html: article.content}} />
    </article>
    <nav aria-label="עוד בפרשת השבוע">
      <Link href={archive}>לכל הפרשות ←</Link>
      {related.slice(0, 1).map(item => <Link key={item.id} href={'/articles/'+item.slug}>{item.title} ←</Link>)}
    </nav>
  </main>;
}
