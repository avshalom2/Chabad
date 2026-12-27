'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './HomeEvent.module.css';

const weekday = new Intl.DateTimeFormat('he-IL', { weekday: 'long', timeZone: 'Asia/Jerusalem' });

export default function HomeEvent({ children }) {
  const [events, setEvents] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch('/api/events/home', { signal: controller.signal });
        if (response.ok) setEvents(await response.json());
      } catch {
        // Keep the original statement if the events service is unavailable.
      }
    }
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, []);

  const [paused, setPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const touch = useRef(null);
  const count = events.length;
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true);
  }, []);
  useEffect(() => {
    if (count < 2 || paused || hover) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % count), 7000);
    return () => clearInterval(timer);
  }, [count, paused, hover]);

  if (!events.length) return children;
  const current = index % events.length;
  function select(i) {
    setIndex((i + count) % count);
    setPaused(true);
  }
  return <section className={styles.band} dir="rtl" aria-label="אירועים בבית חב״ד"
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }}
    onTouchEnd={e => {
      if (!touch.current || count < 2) return;
      const dx = e.changedTouches[0].clientX - touch.current.clientX;
      const dy = e.changedTouches[0].clientY - touch.current.clientY;
      touch.current = null;
      if (Math.abs(dx) > Math.max(40, Math.abs(dy))) select(current + Math.sign(dx));
    }}>
    <div className={styles.stack} aria-live={paused ? 'polite' : 'off'}>
      {events.map((event, i) => {
        const date = new Date(event.day + 'T12:00:00Z');
        const image = /^(https:\/\/|\/(?!\/))/.test(event.home_image) && event.home_image;
        return <div key={event.id} className={styles.inside} aria-hidden={i !== current}>
      {image && <div className={styles.portrait}><img src={image} alt="" className={image === '/rambam.jpg' ? styles.rambam : undefined} /></div>}
            <div className={styles.copy}>
              <div className={styles.gold}>{i ? 'אירועים בבית חב״ד' : 'האירוע הקרוב בבית חב״ד'}</div>
              <h2>{event.title}</h2>
              <p>{event.description}</p>
            </div>
            <div className={styles.where}>
              <div>
                <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>
                <b>{weekday.format(date)}, {date.getUTCDate()}.{date.getUTCMonth()+1}</b> · <b>{event.event_time.slice(0,5)}</b>
              </div>
              {event.location && <div>
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z"/><circle cx="12" cy="9" r="3"/></svg>
                {event.location}
              </div>}
            </div>
          </div>;
      })}
    </div>
    {count > 1 && <div className={styles.controls}>
      <button type="button" aria-label={paused ? 'הפעלת מעבר אוטומטי' : 'השהיית מעבר אוטומטי'}
        onClick={() => setPaused(!paused)}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M3 1L15 8L3 15Z' : 'M3 2h3v12H3zM10 2h3v12h-3z'} />
        </svg>
      </button>
      {events.map((item, i) => <button type="button" key={item.id}
        aria-label={item.title} aria-current={i === current} onClick={() => select(i)}><span /></button>)}
    </div>}
  </section>;
}
