'use client';

import { useEffect, useState } from 'react';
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

  if (!events.length) return children;
  const current = index % events.length;
  const event = events[current];
  const date = new Date(event.day + 'T12:00:00Z');
  const image = /^(https:\/\/|\/(?!\/))/.test(event.home_image) && event.home_image;

  return <section className={styles.band} dir="rtl" aria-label="אירועים בבית חב״ד">
    <div className={styles.inside} aria-live="polite">
      {image && <img className={styles.portrait} src={image} alt="" />}
      <div className={styles.copy}>
        <div className={styles.gold}>{current ? 'אירועים בבית חב״ד' : 'האירוע הקרוב בבית חב״ד'}</div>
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
        {events.length > 1 && <div>
          <button type="button" aria-label="האירוע הקודם" onClick={() => setIndex((current + events.length - 1) % events.length)}>→</button>
          {current + 1} מתוך {events.length}
          <button type="button" aria-label="האירוע הבא" onClick={() => setIndex((current + 1) % events.length)}>←</button>
        </div>}
      </div>
    </div>
  </section>;
}
