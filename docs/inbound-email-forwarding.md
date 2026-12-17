# Incoming email forwarding

The signed `email.received` webhook at `/api/resend/inbound` forwards messages addressed to `info@chabadmaskit.org.il`. Set the following server-only Vercel Production variables before deploying:

- `RESEND_INBOUND_API_KEY`: a Resend API key with full access to retrieve received mail and send the forward.
- `RESEND_WEBHOOK_SECRET`: the signing secret of the Resend webhook.
- `EMAIL_FORWARD_INFO`: comma-separated destination addresses, for example `kfar770@gmail.com,avsha12@gmail.com`.

Keep the existing `RESEND_API_KEY`; this integration does not change outgoing mail configuration. Add a Resend webhook for the production URL and subscribe to `email.received`. Never put a secret in source control.

The database account needs permission to create the `inbound_forwarded_emails` table and to read and write it. The table contains only the received email ID and forwarding timestamp. A transaction serializes simultaneous retries. Resend's send idempotency key also protects the send/commit gap for 24 hours. If the process loses its database commit after a successful send and the event is replayed only after that 24-hour window, duplicates are possible; inspect Resend sending history before replaying older failures.

Resend must be able to retrieve the original raw message. Messages or attachments exceeding provider limits cannot be forwarded and the webhook returns an error for retry. The endpoint logs no message contents, addresses, API responses, or secrets. A successful send response means Resend accepted the message, not that Gmail delivered it; check Resend's delivery events and Gmail spam when testing. Previously received messages are not forwarded automatically; replay an event in Resend if appropriate.
