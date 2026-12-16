CREATE TABLE IF NOT EXISTS login_rate_limits (
  key_hash CHAR(64) PRIMARY KEY,
  attempts INT NOT NULL,
  expires_at DATETIME NOT NULL,
  INDEX idx_login_rate_limits_expires (expires_at)
);
