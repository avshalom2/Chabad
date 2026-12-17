'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './login.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [verification, setVerification] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetStep, setResetStep] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');

  async function handleReset(e) {
    e.preventDefault();
    setError('');
    if (resetStep === 'code' && password !== confirmPassword) { setError('הסיסמאות אינן תואמות'); return; }
    setLoading(true);
    try {
      const res = await fetch(resetStep === 'email' ? '/api/auth/forgot-password' : '/api/auth/complete-password-recovery', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resetStep === 'email' ? { email } : { code, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'הפעולה נכשלה'); return; }
      if (resetStep === 'email') { setResetStep('code'); setCode(''); }
      else { setResetStep(''); setPassword(''); setConfirmPassword(''); setCode(''); setMessage('הסיסמה עודכנה. אפשר להתחבר עם הסיסמה החדשה.'); }
    } catch { setError('הפעולה נכשלה. יש לנסות שוב.'); }
    finally { setLoading(false); }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(verification ? '/api/auth/verify-login' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(verification ? { code } : { email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      if (!verification) {
        setPassword('');
        setVerification(true);
        setLoading(false);
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className={styles.loginContainer}>
      <div className={styles.loginBox}>
        <h1>Chabad Admin</h1>
        <p className={styles.subtitle}>{resetStep === 'email' ? 'איפוס סיסמה באמצעות כתובת האימייל של המשתמש' : resetStep === 'code' ? 'אם הכתובת רשומה במערכת, נשלח אליה קוד. הקוד תקף ל־10 דקות.' : verification ? 'קוד אימות נשלח לכתובת האימייל שלך. הקוד תקף ל־10 דקות.' : 'Content Management System'}</p>

        {resetStep ? <form onSubmit={handleReset} className={styles.loginForm}>
          {error && <div className={styles.error} role="alert">{error}</div>}
          {resetStep === 'email' ? <div className={styles.formGroup}><label htmlFor="reset-email">אימייל</label><input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={loading} /></div> : <>
            <div className={styles.formGroup}><label htmlFor="reset-code">קוד אימות</label><input id="reset-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required disabled={loading} /></div>
            <div className={styles.formGroup}><label htmlFor="new-password">סיסמה חדשה (לפחות 12 תווים)</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={password} onChange={(e) => setPassword(e.target.value)} required disabled={loading} /></div>
            <div className={styles.formGroup}><label htmlFor="confirm-password">אימות סיסמה חדשה</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={loading} /></div>
          </>}
          <button className={styles.submitBtn} type="submit" disabled={loading}>{loading ? 'נא להמתין...' : resetStep === 'email' ? 'שליחת קוד איפוס' : 'עדכון סיסמה'}</button>
          <button type="button" disabled={loading} onClick={() => { setResetStep(''); setError(''); setPassword(''); setConfirmPassword(''); setCode(''); }}>חזרה לכניסה</button>
        </form> : <>
        {message && <p role="status">{message}</p>}

        <form onSubmit={handleLogin} className={styles.loginForm}>
          {error && <div className={styles.error}>{error}</div>}

          {!verification && <><div className={styles.formGroup}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="admin@chabad.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div></>}

          {verification && <div className={styles.formGroup}>
            <label htmlFor="code">קוד אימות</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required disabled={loading} />
          </div>}

          <button
            type="submit"
            disabled={loading}
            className={styles.submitBtn}
          >
            {loading ? 'נא להמתין...' : verification ? 'אימות וכניסה' : 'שליחת קוד אימות'}
          </button>
          {verification && <button type="button" onClick={() => { setVerification(false); setCode(''); setError(''); }} disabled={loading}>חזרה לכניסה ושליחת קוד חדש</button>}
          {!verification && <button type="button" disabled={loading} onClick={() => { setResetStep('email'); setError(''); setMessage(''); setPassword(''); }}>שכחתי סיסמה</button>}
        </form>
        </>}
      </div>
    </div>
  );
}
