import { changePassword, getUserByEmail, passwordNeedsUpgrade, verifyPassword } from '@/lib/users.js';
import { createLoginChallenge } from '@/lib/login-verification.js';
import { cookies } from 'next/headers';
import { checkLoginRateLimit } from '@/lib/login-rate-limit.js';

export async function POST(request) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    // Validate input
    if (!email || !password || email.length > 254 || password.length > 1024) {
      return Response.json(
        { error: 'Email and password required' },
        { status: 400 }
      );
    }

    if (!await checkLoginRateLimit(email)) {
      return Response.json({ error: 'יותר מדי ניסיונות כניסה. יש לנסות שוב בעוד 15 דקות.' }, { status: 429, headers: { 'Retry-After': '900' } });
    }

    // Find user by email
    const user = await getUserByEmail(email);
    if (!user) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    if (!user.password_hash) {
      console.error('Login failed: user has no password hash');
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Verify password
    const passwordValid = await verifyPassword(password, user.password_hash);
    if (!passwordValid) {
      return Response.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    if (passwordNeedsUpgrade(user.password_hash)) {
      await changePassword(user.id, password);
    }

    const token = await createLoginChallenge(user);
    const cookieStore = await cookies();
    cookieStore.set('login_challenge', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 10,
      path: '/',
    });
    return Response.json({ verificationRequired: true });
  } catch (error) {
    console.error('❌ Login error:', error);
    return Response.json(
      { error: 'An error occurred during login' },
      { status: 500 }
    );
  }
}
