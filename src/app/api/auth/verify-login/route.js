import { cookies, headers } from 'next/headers';
import { consumeLoginChallenge } from '@/lib/login-verification.js';
import { createSession } from '@/lib/sessions.js';
import { getUserById } from '@/lib/users.js';

export async function POST(request) {
  try {
    const { code } = await request.json();
    const cookieStore = await cookies();
    const userId = await consumeLoginChallenge(cookieStore.get('login_challenge')?.value, String(code || '').trim());
    if (!userId) return Response.json({ error: 'הקוד שגוי או שפג תוקפו. לאחר חמישה ניסיונות יש להתחבר מחדש.' }, { status: 401 });
    cookieStore.delete('login_challenge');
    const user = await getUserById(userId);
    if (!user?.is_active) return Response.json({ error: 'המשתמש אינו פעיל' }, { status: 401 });
    const requestHeaders = await headers();
    const sessionId = await createSession(userId, requestHeaders.get('x-forwarded-for') || requestHeaders.get('x-real-ip') || 'unknown', requestHeaders.get('user-agent') || 'unknown');
    cookieStore.set('session_id', sessionId, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/' });
    return Response.json({ success: true });
  } catch (error) {
    console.error('Login verification failed:', error);
    return Response.json({ error: 'אימות הכניסה נכשל. יש לנסות שוב.' }, { status: 500 });
  }
}
