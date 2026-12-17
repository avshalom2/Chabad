import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { Resend } from 'resend';
import { destinations, forwardInbound } from '../src/lib/inbound-forwarding.js';

const raw = 'From: Example <person@example.com>\r\nTo: info@chabadmaskit.org.il\r\nSubject: Hello\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=abc\r\n\r\n--abc\r\nContent-Type: text/plain\r\n\r\nBody text\r\n--abc\r\nContent-Type: text/plain; name="file.txt"\r\nContent-Disposition: attachment; filename="file.txt"\r\n\r\nattachment body\r\n--abc--\r\n';

test('Resend verifies the unmodified signed webhook body', () => {
  const key = Buffer.from('test-signing-secret-32-bytes-long');
  const secret = `whsec_${key.toString('base64')}`;
  const payload = JSON.stringify({ type: 'email.received', data: { email_id: 'id-1' } });
  const id = 'msg_test';
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = `v1,${createHmac('sha256', key).update(`${id}.${timestamp}.${payload}`).digest('base64')}`;
  const resend = new Resend('re_test');
  const verify = (body) => resend.webhooks.verify({ payload: body, headers: { id, timestamp, signature }, webhookSecret: secret });
  assert.equal(verify(payload).type, 'email.received');
  assert.throws(() => verify(`${payload} `));
});

test('forwarding validates destinations and rejects local loops', () => {
  assert.deepEqual(destinations('kfar770@gmail.com, avsha12@gmail.com'), ['kfar770@gmail.com', 'avsha12@gmail.com']);
  assert.throws(() => destinations('info@chabadmaskit.org.il'));
  assert.throws(() => destinations('broken'));
});

test('forwards once, preserves reply and attachment, and ignores unrelated events', async () => {
  let sent = false;
  let payload;
  const connection = {
    async query(sql) {
      if (sql.startsWith('SELECT')) return { rows: [{ sent_at: sent ? 'now' : null }] };
      if (sql.startsWith('UPDATE')) sent = true;
      return { rows: [] };
    },
    release() {},
  };
  const resend = { emails: {
    receiving: { get: async () => ({ data: { from: 'Example <person@example.com>', reply_to: ['reply@example.com'], subject: 'Hello', raw: { download_url: 'https://example.test/raw' } } }) },
    send: async (value, options) => { payload = value; assert.match(options.idempotencyKey, /^inbound-info\//); return { data: { id: 'sent-id' } }; },
  } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(raw);
  try {
    const args = { event: { type: 'email.received', data: { email_id: 'abc-123', to: ['info@chabadmaskit.org.il'] } }, resend, pool: { connect: async () => connection }, dbType: 'postgres', target: 'kfar770@gmail.com,avsha12@gmail.com' };
    assert.equal(await forwardInbound(args), 'forwarded');
    assert.equal(payload.replyTo, 'reply@example.com');
    assert.equal(payload.subject, 'Hello');
    assert.match(payload.text, /Example <person@example.com>/);
    assert.equal(payload.attachments[0].filename, 'file.txt');
    assert.equal(Buffer.from(payload.attachments[0].content, 'base64').toString().trim(), 'attachment body');
    assert.equal(await forwardInbound(args), 'duplicate');
    assert.equal(await forwardInbound({ ...args, event: { type: 'email.received', data: { to: ['other@example.com'] } } }), 'ignored');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
