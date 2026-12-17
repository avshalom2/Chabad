import PostalMime from 'postal-mime';
import { createHash } from 'node:crypto';

const SOURCE = 'info@chabadmaskit.org.il';
const FORWARD_FROM = 'forward@chabadmaskit.org.il';

function address(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) return '';
  const match = value.trim().match(/^(?:[^<>]*<)?([^\s<>@,]+@[^\s<>@,]+)>?$/);
  return match ? match[1].toLowerCase() : '';
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function destinations(value) {
  const result = [...new Set((value || '').split(',').map(address).filter(Boolean))];
  if (!result.length || result.length !== new Set((value || '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean)).size) throw new Error('Invalid forwarding destinations');
  if (result.some((item) => item.endsWith('@chabadmaskit.org.il'))) throw new Error('Forwarding loop risk');
  return result;
}

export async function forwardInbound({ event, resend, pool, dbType, target }) {
  if (event.type !== 'email.received') return 'ignored';
  const data = event.data || {};
  const recipients = [data.to, data.cc, data.bcc].flatMap((items) => Array.isArray(items) ? items : []);
  if (!recipients.some((item) => address(item) === SOURCE)) return 'ignored';
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(data.email_id || '')) throw new Error('Invalid email ID');
  const to = destinations(target);
  const pg = dbType === 'postgres' || dbType === 'pg';
  const connection = pg ? await pool.connect() : await pool.getConnection();
  let started = false;
  try {
    await connection.query('CREATE TABLE IF NOT EXISTS inbound_forwarded_emails (email_id VARCHAR(100) PRIMARY KEY, sent_at TIMESTAMP NULL)');
    await connection.query(pg ? 'BEGIN' : 'START TRANSACTION');
    started = true;
    if (pg) {
      await connection.query('INSERT INTO inbound_forwarded_emails (email_id) VALUES ($1) ON CONFLICT (email_id) DO NOTHING', [data.email_id]);
    } else {
      await connection.query('INSERT IGNORE INTO inbound_forwarded_emails (email_id) VALUES (?)', [data.email_id]);
    }
    const result = await connection.query(`SELECT sent_at FROM inbound_forwarded_emails WHERE email_id = ${pg ? '$1' : '?'} FOR UPDATE`, [data.email_id]);
    const row = pg ? result.rows[0] : result[0][0];
    if (row.sent_at) {
      await connection.query('COMMIT');
      started = false;
      return 'duplicate';
    }
    const received = await resend.emails.receiving.get(data.email_id);
    if (received.error || !received.data?.raw?.download_url) throw new Error('Unable to retrieve incoming email');
    const email = received.data;
    const sender = address(email.from);
    if (!sender || sender === FORWARD_FROM || sender === SOURCE || email.headers?.['x-chabad-forwarded'] === '1') {
      await connection.query('ROLLBACK');
      started = false;
      return 'ignored';
    }
    const raw = await fetch(email.raw.download_url, { signal: AbortSignal.timeout(25000) });
    if (!raw.ok) throw new Error('Unable to retrieve incoming content');
    const parsed = await PostalMime.parse(await raw.arrayBuffer(), { attachmentEncoding: 'base64' });
    const originalFrom = String(email.from || sender).replace(/[\r\n]/g, ' ');
    const replyTo = (Array.isArray(email.reply_to) ? email.reply_to : [email.reply_to]).map(address).find(Boolean) || sender;
    const attachments = parsed.attachments.map((item) => ({
      filename: item.filename || 'attachment',
      content: item.content.toString(),
      contentType: item.mimeType,
      ...(item.contentId ? { contentId: item.contentId.replace(/^<|>$/g, '') } : {}),
    }));
    const prefix = `Original sender: ${originalFrom}\n\n`;
    const payload = {
      from: FORWARD_FROM, to, replyTo,
      subject: email.subject || '(no subject)',
      text: prefix + (parsed.text || ''),
      ...(parsed.html ? { html: `<p>Original sender: ${escapeHtml(originalFrom)}</p><hr>${parsed.html}` } : {}),
      ...(attachments.length ? { attachments } : {}),
      headers: { 'X-Chabad-Forwarded': '1', 'Auto-Submitted': 'auto-forwarded' },
    };
    const key = `inbound-info/${createHash('sha256').update(data.email_id).digest('hex')}`;
    const sent = await resend.emails.send(payload, { idempotencyKey: key });
    if (sent.error || !sent.data?.id) throw new Error('Unable to forward incoming email');
    await connection.query(`UPDATE inbound_forwarded_emails SET sent_at = CURRENT_TIMESTAMP WHERE email_id = ${pg ? '$1' : '?'}`, [data.email_id]);
    await connection.query('COMMIT');
    started = false;
    return 'forwarded';
  } catch (error) {
    if (started) await connection.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    connection.release();
  }
}
