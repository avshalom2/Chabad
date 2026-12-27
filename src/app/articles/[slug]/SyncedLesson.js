'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './SyncedLesson.module.css';

function stamp(seconds) {
  return new Date(Math.round(seconds) * 1000).toISOString().slice(14, 19);
}

const host = 'https://www.youtube-nocookie.com';

function send(frame, command) {
  frame.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...command }), host);
}

export default function SyncedLesson({ videoId, title, cues, sources, chapter }) {
  const frame = useRef(null);

  const list = useRef(null);
  const panel = useRef(null);
  const [current, setCurrent] = useState(-1);
  const [follow, setFollow] = useState(true);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = sources.findLast(part => part.from <= current) || sources[0];

  useEffect(() => {
    const iframe = frame.current;
    const panelElement = panel.current;
    let playing = false;
    // Listen to the embedded player's clock, including seeks and changes in playback speed.
    const listen = () => send(iframe, { event: 'listening' });
    const retry = setInterval(listen, 400);
    const timeout = setTimeout(() => {
      clearInterval(retry);
      setFailed(true);
    }, 15000);

    function receive(event) {
      if (event.origin !== host || event.source !== iframe.contentWindow) return;
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (!message) return;
      if (['onReady', 'initialDelivery', 'alreadyInitialized'].includes(message.event)) {
        clearInterval(retry);
        clearTimeout(timeout);
        setReady(true);
        setFailed(false);
      }
      if (message.event !== 'infoDelivery' && message.event !== 'initialDelivery') return;
      const { currentTime, playerState } = message.info || {};
      if (Number.isFinite(currentTime)) {
        const index = cues.findIndex(c => currentTime >= c.start && currentTime < c.end);
        setCurrent(currentTime >= cues.at(-1).end ? cues.length : index);
      }
      if (playerState === 1 && !playing) {
        const box = panelElement.getBoundingClientRect();
        if (box.top < 0 || box.bottom > window.innerHeight) panelElement.scrollIntoView({ block: 'start' });
      }
      if (playerState !== undefined) playing = playerState === 1;
    }
    window.addEventListener('message', receive);
    iframe.addEventListener('load', listen);
    listen();
    return () => {
      clearInterval(retry);
      clearTimeout(timeout);
      window.removeEventListener('message', receive);
      iframe.removeEventListener('load', listen);
    };
  }, [cues]);

  useEffect(() => {
    if (!follow || current < 0 || current >= cues.length) return;
    const box = list.current;
    const row = box.children[current];
    const top = row.offsetTop;
    const animate = Math.abs(top - box.scrollTop) < box.clientHeight &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reserve just enough space after the final cue to align it at the top too.
    const last = box.lastElementChild;
    let animation;
    function align(smooth) {
      cancelAnimationFrame(animation);
      box.style.setProperty('--tail', Math.max(0, box.clientHeight - last.offsetHeight) + 'px');
      const start = box.scrollTop;
      const distance = row.offsetTop - start;
      if (!smooth || Math.abs(distance) < 1) {
        box.scrollTop = row.offsetTop;
        return;
      }
      const started = performance.now();
      function step(now) {
        const progress = Math.min(1, Math.max(0, now - started) / 750);
        const eased = (1 - Math.cos(Math.PI * progress)) / 2;
        box.scrollTop = start + distance * eased;
        if (progress < 1) animation = requestAnimationFrame(step);
      }
      animation = requestAnimationFrame(step);
    }
    align(animate);
    let width = box.clientWidth;
    let height = box.clientHeight;
    const observer = new ResizeObserver(() => {
      if (width === box.clientWidth && height === box.clientHeight) return;
      width = box.clientWidth;
      height = box.clientHeight;
      align(false);
    });
    observer.observe(box);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
    };
  }, [current, follow, cues.length]);

  function jump(i) {
    if (!ready) return;
    setFollow(true);
    setCurrent(i);
    send(frame.current, { event: 'command', func: 'seekTo', args: [cues[i].start, true] });
    send(frame.current, { event: 'command', func: 'playVideo', args: [] });
    panel.current.scrollIntoView({ block: 'start' });
  }

  return <section ref={panel} className={styles.panel} aria-label="לימוד התניא עם תמלול מסונכרן">
    <iframe ref={frame} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen src={`${host}/embed/${videoId}?enablejsapi=1&playsinline=1&rel=0`} />
    <div className={styles.source} key={source.from}>
      <strong>לשון התניא · פרק {chapter}</strong>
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
