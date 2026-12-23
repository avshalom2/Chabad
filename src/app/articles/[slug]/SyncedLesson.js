'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './SyncedLesson.module.css';

function stamp(seconds) {
  return new Date(seconds * 1000).toISOString().slice(14, 19);
}

export default function SyncedLesson({ videoId, title, cues, sources }) {
  const frame = useRef(null);
  const player = useRef(null);
  const list = useRef(null);
  const panel = useRef(null);
  const [current, setCurrent] = useState(-1);
  const [follow, setFollow] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = sources.findLast(part => part.from <= current) || sources[0];

  useEffect(() => {
    let disposed = false;
    let timer;
    let api;
    const timeout = setTimeout(() => setFailed(true), 15000);
    const iframe = frame.current;
    const url = new URL(iframe.src);
    url.searchParams.set('origin', window.location.origin);
    iframe.src = url.href;

    if (!window.YT?.Player && !document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    }

    function sample() {
      if (disposed) return;
      const t = api.getCurrentTime();
      setCurrent(cues.findIndex(c => t >= c.start && t < c.end));
    }
    const waiting = setInterval(() => {
      if (!window.YT?.Player) return;
      clearInterval(waiting);
      api = new window.YT.Player(iframe, {
        events: {
          onReady() {
            if (disposed) return;
            clearTimeout(timeout);
            player.current = api;
            setReady(true);
            setFailed(false);
            timer = setInterval(sample, 120);
          },
          onStateChange({ data }) {
            if (disposed) return;
            if (data === 1) {
              const box = panel.current.getBoundingClientRect();
              if (box.top < 0 || box.bottom > window.innerHeight) panel.current.scrollIntoView({ block: 'start' });
            }
          },
          onError() { if (!disposed) setFailed(true); },
        },
      });
    }, 100);
    return () => {
      disposed = true;
      clearTimeout(timeout);
      clearInterval(waiting);
      clearInterval(timer);
      player.current = null;
      api?.destroy();
    };
  }, [cues]);

  useEffect(() => {
    if (!follow || current < 0) return;
    const box = list.current;
    const row = box.children[current];
    box.scrollTo({ top: row.offsetTop - (box.clientHeight - row.offsetHeight) / 2,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [current, follow]);

  function jump(i) {
    if (!player.current) return;
    setFollow(true);
    player.current.seekTo(cues[i].start, true);
    player.current.playVideo();
  }

  return <section ref={panel} className={styles.panel} aria-label="לימוד התניא עם תמלול מסונכרן">
    <iframe ref={frame} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen src={`https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&playsinline=1&rel=0`} />
    <div className={styles.source} key={source.from}>
      <strong>לשון התניא · פרק ט׳</strong>
      <blockquote>{source.text}</blockquote>
    </div>
    <div className={styles.bar}>
      <strong>דברי הרב</strong>
      <button type="button" aria-pressed={follow} onClick={() => setFollow(!follow)}>
        {follow ? 'השהיית גלילה' : 'חזרה למעקב'}
      </button>
    </div>
    {failed && <small role="status">הסנכרון לא זמין כרגע. אפשר לקרוא את התמלול בגלילה ידנית.</small>}
    <div ref={list} className={styles.list} tabIndex={0} aria-label="תמלול השיעור"
      onWheel={() => setFollow(false)} onTouchMove={() => setFollow(false)}>
      {cues.map(({ start, text }, i) => <button key={start} type="button"
        aria-current={i === current ? 'true' : undefined} disabled={!ready}
        onClick={() => jump(i)}>
        <time dir="ltr">{stamp(start)}</time><span>{text}</span>
      </button>)}
    </div>
  </section>;
}
