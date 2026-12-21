'use client';

import { useEffect, useState } from 'react';
import { defaultStoreHours } from '@/lib/store-hours-defaults.js';
import styles from './weekly-prayers.module.css';

export default function StoreHoursPanel() {
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/admin/settings?keys=store_hours', {
          signal: controller.signal, cache: 'no-store',
        });
        const result = await response.json();
        if (!response.ok || !result.success || !result.data) throw new Error();
        setValues({ ...defaultStoreHours, ...result.data.store_hours });
      } catch {
        if (!controller.signal.aborted) setMessage('טעינת שעות החנות נכשלה. יש לרענן את הדף.');
      }
    }
    load();
    return () => controller.abort();
  }, []);

  function update(key, value) {
    setValues({ ...values, [key]: value });
    setMessage('');
  }

  async function save(event) {
    event.preventDefault();
    const days = values.days.trim();
    const range = values.hours.trim().match(/^([01]\d|2[0-3]):([0-5]\d)\s*[-–—]\s*([01]\d|2[0-3]):([0-5]\d)$/);
    if (!days || !range || range[1] + range[2] >= range[3] + range[4]) {
      setMessage('יש להזין ימי פעילות וטווח שעות תקין, לדוגמה ' + defaultStoreHours.hours);
      return;
    }
    const value = { ...values, days, hours: range[1] + ':' + range[2] + '–' + range[3] + ':' + range[4] };
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/admin/settings/store_hours', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value }),
      });
      if (!response.ok || !(await response.json()).success) throw new Error();
      setValues(value);
      setMessage('שעות החנות נשמרו בהצלחה');
    } catch {
      setMessage('שמירת שעות החנות נכשלה. נסו שוב.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.weekPanel} onSubmit={save} aria-label="שעות פתיחת החנות">
      <div className={styles.storeHeading}>
        <h2>שעות פתיחת החנות</h2>
        <p>השעות יופיעו באתר ובתמונת השיתוף ויישארו בתוקף עד לעדכון הבא.</p>
      </div>
      {values && <>
        <div className={styles.fieldGroup}>
          <label htmlFor="store-days">ימי פעילות</label>
          <input id="store-days" required disabled={saving} value={values.days} onChange={e => update('days', e.target.value)} />
        </div>
        <div className={styles.fieldGroup}>
          <label htmlFor="store-hours">שעות פתיחה</label>
          <input id="store-hours" dir="ltr" required disabled={saving} value={values.hours} onChange={e => update('hours', e.target.value)} />
        </div>
        <button className={styles.primaryBtn} type="submit" disabled={saving}>
          {saving ? 'שומר...' : 'שמור שעות חנות'}
        </button>
      </>}
      <div role="status" className={styles.storeStatus}>{message || (!values && 'טוען שעות פתיחה…')}</div>
    </form>
  );
}
