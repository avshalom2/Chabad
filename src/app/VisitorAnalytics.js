'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import styles from './VisitorAnalytics.module.css';

const key = 'maskit-analytics-v1';
const destination = 'G-XJDNPHEHKZ';
const disabled = 'ga-disable-' + destination;

function isPublic(path) {
  return path && !/^\/(admin|login|homepage-preview|api)(\/|$)/i.test(path);
}

export function PrivacySettings() {
  const path = usePathname();
  if (!isPublic(path)) return null;
  return <button type="button" className={styles.settings}
    onClick={() => window.dispatchEvent(new Event('maskit:privacy'))}>הגדרות פרטיות</button>;
}

function startMeasurement() {
  window[disabled] = false;
  if (document.getElementById('maskit-google-tag')) return;
  window.dataLayer ||= [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_personalization: 'denied', ad_user_data: 'denied',
  });
  gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false });
  gtag('js', new Date());
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.id = 'maskit-google-tag';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-5HHPBK3X';
  document.head.appendChild(script);
}

function recordClick(event) {
  const link = event.target.closest('a, [data-prayer-action]');
  if (!link || window[disabled] || !isPublic(location.pathname)) return;
  let name = link.dataset.prayerAction;
  if (link.protocol === 'tel:') name = 'phone_click';
  else if (['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(link.hostname)) name = 'whatsapp_click';
  else if (link.pathname === '/donate') name = 'donate_click';
  if (name) {
    function gtag() { window.dataLayer.push(arguments); }
    gtag('event', name, { send_to: destination });
  }
}

export default function VisitorAnalytics() {
  const path = usePathname();
  const [choice, setChoice] = useState(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const open = () => setEditing(true);
    window.addEventListener('maskit:privacy', open);
    return () => window.removeEventListener('maskit:privacy', open);
  }, []);

  useEffect(() => {
    if (!['www.chabadmaskit.org.il', 'chabadmaskit.org.il'].includes(location.hostname)) return;
    function readChoice() {
      try { setChoice(localStorage.getItem(key) === 'yes' ? 'yes' : localStorage.getItem(key) === 'no' ? 'no' : 'ask'); }
      catch { setChoice('ask'); }
    }
    readChoice();
    window.addEventListener('storage', readChoice);
    return () => window.removeEventListener('storage', readChoice);
  }, []);

  useEffect(() => {
    if (choice !== 'yes' || !isPublic(path)) {
      window[disabled] = true;
      return;
    }
    startMeasurement();
    document.addEventListener('click', recordClick, true);
    return () => {
      window[disabled] = true;
      document.removeEventListener('click', recordClick, true);
    };
  }, [choice, path]);

  function choose(value) {
    if (value === 'no') window[disabled] = true;
    try { localStorage.setItem(key, value); } catch { /* Session only */ }
    setChoice(value);
    setEditing(false);
  }

  if (!choice || !isPublic(path)) return null;
  return <>
    {(choice === 'ask' || editing) && (
      <aside className={styles.notice} dir="rtl" aria-label="הגדרות פרטיות">
        <p>האם לאשר שימוש בעוגיות (Cookies)?</p>
        <div>
          <button onClick={() => choose('yes')}>קבל</button>
          <button onClick={() => choose('no')}>דחה</button>
        </div>
      </aside>
    )}
  </>;
}
