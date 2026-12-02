-- Rolling sessions. `created_at` is the sign-in time, for the 90 day cap. A
-- session from before this lasted 30 days, so its sign-in was `expires_at`
-- minus 30 days.

ALTER TABLE sessions ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
UPDATE sessions SET created_at = expires_at - 30 * 24 * 60 * 60 * 1000;
