CREATE TABLE IF NOT EXISTS login_rate_limits (
  key_hash CHAR(64) PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_rate_limits_expires ON login_rate_limits(expires_at);
