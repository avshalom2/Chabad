import { cookies } from 'next/headers';
import { completePasswordRecovery } from '@/lib/password-recovery.js';

export async function POST(request) {
  try {
    const { code, password } = await request.json();
    if (typeof password !== 'string' || password.length < 12 || password.length > 1024) return Response.json({ error: 'הסיסמה חייבת להכיל בין 12 ל־1024 תווים' }, { status: 400 });
    const store = await cookies();
    const success = await completePasswordRecovery(store.get('password_recovery')?.value, String(code || '').trim(), password);
    if (!success) return Response.json({ error: 'הקוד שגוי או שפג תוקפו. לאחר חמישה ניסיונות יש לבקש קוד חדש.' }, { status: 400 });
    store.delete('password_recovery');
    store.delete('session_id');
    store.delete('login_challenge');
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Password recovery completion failed');
    return Response.json({ error: 'איפוס הסיסמה נכשל. יש לנסות שוב.' }, { status: 500 });
  }
}
