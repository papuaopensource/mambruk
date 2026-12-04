-- Mambruk SQLite schema for Cloudflare D1

-- Short links. handle is '' for root codes, since UNIQUE ignores NULLs.
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle TEXT NOT NULL DEFAULT '',
  code TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  clicks INTEGER DEFAULT 0,
  -- Owner of a link made while signed in. NULL for anonymous links.
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  UNIQUE(handle, code)
);
CREATE INDEX IF NOT EXISTS idx_links_code ON links(handle, code);
CREATE INDEX IF NOT EXISTS idx_links_created_at ON links(created_at);
CREATE INDEX IF NOT EXISTS idx_links_user ON links(user_id);

-- provider and provider_id are from the OAuth days. Email accounts store
-- 'email' and the address.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'free',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(provider, provider_id)
);

-- A session expires SESSION_DAYS after sign-in or its last renewal, and never
-- later than SESSION_MAX_DAYS after created_at, the sign-in time.
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Emailed links. token_hash is the SHA-256 of the token in the link. A sign-in
-- link has purpose 'signin', and name is from the sign-up form for an account
-- the link creates. An email change link has purpose 'email_change', email is
-- the new address and user_id the account that asked.
CREATE TABLE IF NOT EXISTS login_tokens (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  purpose TEXT NOT NULL DEFAULT 'signin',
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_login_tokens_email ON login_tokens(email);

CREATE TABLE IF NOT EXISTS pages (
  handle TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tagline TEXT,
  avatar_url TEXT,
  theme TEXT NOT NULL DEFAULT 'noir',
  colors TEXT,
  style TEXT NOT NULL DEFAULT 'classic',
  published INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle TEXT NOT NULL REFERENCES pages(handle) ON DELETE CASCADE,
  section TEXT,
  label TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  icon TEXT,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_page_links_handle ON page_links(handle, position);

-- Handles of deleted accounts. Nobody can claim them again, so links already
-- shared under /@handle never open someone else's page.
CREATE TABLE IF NOT EXISTS retired_handles (
  handle TEXT PRIMARY KEY,
  retired_at INTEGER NOT NULL
);

-- Seed Papua Open Source
INSERT OR REPLACE INTO pages (handle, title, tagline, avatar_url, theme)
VALUES (
  'papuaopensource',
  'Papua Open Source',
  'Kontribusi Berbasis Open Source untuk Tanah Papua',
  '/assets/pos-logo.png',
  'noir'
);

DELETE FROM page_links WHERE handle = 'papuaopensource';
INSERT INTO page_links (handle, section, label, description, url, icon, position) VALUES
  ('papuaopensource', 'Situs Web', 'Kunjungi Situs Utama Kami', NULL, 'https://papuaopensource.github.io/', 'globe', 1),
  ('papuaopensource', 'Proyek', 'Kastau Muzik', 'Arsip terbuka musik rakyat Papua, dikurasi dari YouTube', 'https://kastaumuzik.com', 'music', 2),
  ('papuaopensource', 'Proyek', 'Papuan Thought', 'Wadah terbuka untuk esai, refleksi, dan tulisan komunitas dari Papua', 'https://papuanthought.com', 'book', 3),
  ('papuaopensource', 'Media Sosial', 'Ikuti Kami di Instagram', NULL, 'https://instagram.com/papuaopensource', 'instagram', 4),
  ('papuaopensource', 'Media Sosial', 'Ikuti Kami di X (Twitter)', NULL, 'https://x.com/papuaopensource', 'x', 5),
  ('papuaopensource', 'Media Sosial', 'Baca Tulisan Kami di Dev To', NULL, 'https://dev.to/papuaopensource', 'article', 6),
  ('papuaopensource', 'Open Source', 'Jelajahi GitHub Kami', NULL, 'https://github.com/papuaopensource', 'github', 7);

-- Seed the @papuaopensource alias
DELETE FROM links WHERE handle = 'papuaopensource';
INSERT INTO links (handle, code, url) VALUES
  ('papuaopensource', 'ig', 'https://instagram.com/papuaopensource'),
  ('papuaopensource', 'x', 'https://x.com/papuaopensource'),
  ('papuaopensource', 'gh', 'https://github.com/papuaopensource'),
  ('papuaopensource', 'dev', 'https://dev.to/papuaopensource'),
  ('papuaopensource', 'muzik', 'https://kastaumuzik.com'),
  ('papuaopensource', 'thought', 'https://papuanthought.com');
