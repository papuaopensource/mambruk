-- Add `login_tokens` for email sign-in. A row holds the SHA-256 hash of a
-- sign-in link's token, never the token, and is spent once. `name` comes from
-- the sign-up form and names the account if the link creates one.

CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_tokens_email ON login_tokens(email);
