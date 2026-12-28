'use client';

import { useRef, useState } from 'react';
import styles from './ProductPhotos.module.css';

export default function ProductPhotos({ photos, title }) {
  const [index, select] = useState(0);
  const zoom = useRef(null);
  if (!photos.length) return null;
  const current = photos[index];
  return <section aria-label="תמונות המוצר" className={styles.gallery}>
    <div className={styles.strip}>
      {photos.map(({ id, image_url }, i) => (
        <button key={id} aria-pressed={index === i} aria-label={`תמונה ${i+1} מתוך ${photos.length}`} onClick={() => select(i)}>
          <img src={image_url} alt="" />
        </button>
      ))}
    </div>
    <button className={styles.hero} onClick={() => zoom.current.showModal()} aria-label="הגדלת תמונה">
      <img src={current.image_url} alt={current.alt_text || title} />
    </button>
    <dialog ref={zoom} aria-label={title} onClick={() => zoom.current.close()}>
      <button aria-label="סגירה">×</button>
      <img src={current.image_url} alt={current.alt_text || title} />
    </dialog>
  </section>;
}
