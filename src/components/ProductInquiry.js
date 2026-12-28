import { inquiryUrl } from '@/lib/product-inquiry';
import styles from './ProductInquiry.module.css';

export default function ProductInquiry({ article, phone }) {
  return (
    <a className={styles.button} href={inquiryUrl(article, phone)}
      target="_blank" rel="noopener noreferrer" aria-label={`לבירור בוואטסאפ על ${article.title}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M3.8 17.4A10 10 0 1 1 7 20.7L2 22z"/>
        <path fill="currentColor" stroke="none" d="M8 6.5q1-.4 1.4.5l1 2.3q.2.5-.9 1.7 1.1 2.2 3.7 3.4l1.2-1.4q.3-.3.9 0l2.2 1.1q.6.3.2 1.5c-.6 1.7-2.4 2-4.2 1.4-3-1-6.6-4.5-6.9-7.6Q6.5 7.4 8 6.5"/>
      </svg>
      לבירור בוואטסאפ
    </a>
  );
}
