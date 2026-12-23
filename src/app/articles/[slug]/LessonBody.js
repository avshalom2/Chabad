'use client';

import { useEffect, useRef } from 'react';
import { lessonVideoId } from '@/lib/tanya';
import styles from './article.module.css';

export default function LessonBody({ videoId, title, html }) {
  const body = useRef(null);
  const player = useRef(null);
  const home = useRef(null);
  const base = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`;

  useEffect(() => {
    const frame = player.current;
    const original = home.current;
    const panel = document.createElement('div');
    panel.className = styles.clip;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'סגירת הסרטון ×';
    panel.append(close);
    let active;
    function reset() {
      active?.setAttribute('aria-expanded', 'false');
      if (panel.contains(frame)) {
        original.append(frame);
        frame.src = base;
      }
      panel.remove();
    }
    close.onclick = () => {
      reset();
      active.focus({ preventScroll: true });
      active.scrollIntoView({ block: 'nearest' });
    };
    panel.onkeydown = event => {
      if (event.key === 'Escape') close.click();
    };

    // The CMS stores timestamps as ordinary YouTube links. Reuse one player to stop overlapping audio.
    const replacements = [];
    for (const link of body.current.querySelectorAll('a[href]')) {
      if (lessonVideoId(link.outerHTML) !== videoId) continue;
      const params = new URL(link.href).searchParams;
      const time = params.get('t') ?? params.get('start');
      if (!time) continue;
      const match = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?$/);
      if (!match) continue;
      const seconds = Number(match[1] || 0)*3600 + Number(match[2] || 0)*60 + Number(match[3] || 0);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = styles.clipButton;
      button.textContent = link.textContent;
      button.setAttribute('aria-expanded', 'false');
      const anchor = link.closest('p') || button;
      button.onclick = () => {
        if (active === button && panel.isConnected) return close.click();
        active?.setAttribute('aria-expanded', 'false');
        active = button;
        button.setAttribute('aria-expanded', 'true');
        anchor.after(panel);
        frame.src = `${base}&start=${seconds}&autoplay=1`;
        panel.append(frame);
        close.focus({ preventScroll: true });
        panel.scrollIntoView({ block: 'nearest' });
      };
      link.replaceWith(button);
      replacements.push([button, link]);
    }
    return () => {
      reset();
      for (const [button, link] of replacements) button.replaceWith(link);
    };
  }, [html, videoId, base]);

  return <>
    <div ref={home}>
      <iframe ref={player} className={styles.lessonVideo} title={title} src={base}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
    </div>
    <div ref={body} className={`${styles.content} ${styles.lesson}`} dangerouslySetInnerHTML={{ __html: html }} />
  </>;
}
