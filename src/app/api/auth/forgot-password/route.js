import { cookies } from 'next/headers';
import { checkLoginRateLimit } from '@/lib/login-rate-limit.js';
import { requestPasswordRecovery } from '@/lib/password-recovery.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'יש להזין כתובת אימייל תקינה' }, { status: 400 });
    const ip = request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    if (!await checkLoginRateLimit(`reset-email:${email}`) || !await checkLoginRateLimit(`reset-ip:${ip}`)) return Response.json({ error: 'יותר מדי ניסיונות. יש לנסות שוב בעוד 15 דקות.' }, { status: 429 });
    const token = await requestPasswordRecovery(email);
    const store = await cookies();
    store.set('password_recovery', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 600, path: '/' });
    return Response.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Password recovery request failed');
    return Response.json({ error: 'לא ניתן לשלוח קוד כרגע. יש לנסות שוב מאוחר יותר.' }, { status: 503 });
  }
}
