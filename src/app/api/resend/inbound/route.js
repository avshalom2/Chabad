import { Resend } from 'resend';
import { getPool } from '@/lib/db.js';
import { forwardInbound } from '@/lib/inbound-forwarding.js';

export const runtime = 'nodejs';

export async function POST(request) {
  const apiKey = process.env.RESEND_INBOUND_API_KEY;
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!apiKey || !secret || !process.env.EMAIL_FORWARD_INFO) {
    console.error('Inbound forwarding is not configured');
    return Response.json({ error: 'Service unavailable' }, { status: 503 });
  }
  const resend = new Resend(apiKey);
  let event;
  try {
    event = resend.webhooks.verify({
      payload: await request.text(),
      headers: {
        id: request.headers.get('svix-id'),
        timestamp: request.headers.get('svix-timestamp'),
        signature: request.headers.get('svix-signature'),
      },
      webhookSecret: secret,
    });
  } catch {
    return Response.json({ error: 'Invalid signature' }, { status: 400 });
  }
  try {
    await forwardInbound({ event, resend, pool: await getPool(), dbType: process.env.DB_TYPE, target: process.env.EMAIL_FORWARD_INFO });
    return Response.json({ ok: true });
  } catch {
    console.error('Inbound email forwarding failed');
    return Response.json({ error: 'Forwarding failed' }, { status: 500 });
  }
}
