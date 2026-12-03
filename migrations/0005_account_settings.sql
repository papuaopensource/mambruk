-- Account settings. Email change links reuse `login_tokens`, told apart by
-- `purpose` and tied to the account in `user_id`. Handles of deleted accounts
-- go to `retired_handles`, so nobody can claim them again.

ALTER TABLE login_tokens ADD COLUMN purpose TEXT NOT NULL DEFAULT 'signin';
ALTER TABLE login_tokens ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS retired_handles (
  handle TEXT PRIMARY KEY,
  retired_at INTEGER NOT NULL
);
