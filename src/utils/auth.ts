import type { APIContext } from 'astro'
import { env as workerEnv } from 'cloudflare:workers'
import { seal, unseal, readCookie } from './session.js'
import { TOKEN_MINUTES, hashToken, newToken } from './emailLogin.js'

export const SESSION_COOKIE = 'mambruk_session'
const SESSION_DAYS = 30
// Live sign-in links one address may hold at a time.
const LINKS_PER_EMAIL = 3

export type User = {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  plan: string
}

type Env = Record<string, string | undefined> & { DB?: D1Database }

// An unset secret is undefined at runtime, whatever wrangler types says.
const env = workerEnv as unknown as Env

// No default secret. A guessable one is the same as no login.
function secret(): string {
  const value = env.AUTH_SECRET
  if (!value || value.length < 32) {
    throw new Error('AUTH_SECRET is not set (32 characters minimum)')
  }
  return value
}

function cookie(name: string, value: string, maxAge: number, url: URL) {
  const parts = [
    `${name}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  // Secure only on https, so  when use `pnpm dev` over http can still log in.
  if (url.protocol === 'https:') parts.push('Secure')
  return parts.join('; ')
}

// createLoginToken stores a new sign-in token for the address and returns it,
// or null when the address already holds LINKS_PER_EMAIL live links. name is
// for an account the link creates.
export async function createLoginToken(
  db: D1Database,
  email: string,
  name: string | null
) {
  const now = Date.now()
  await db
    .prepare('DELETE FROM login_tokens WHERE expires_at < ?')
    .bind(now)
    .run()

  const live = await db
    .prepare('SELECT COUNT(*) AS count FROM login_tokens WHERE email = ?')
    .bind(email)
    .first<{ count: number }>()
  if ((live?.count ?? 0) >= LINKS_PER_EMAIL) return null

  const token = newToken()
  await db
    .prepare(
      `INSERT INTO login_tokens (token_hash, email, name, expires_at)
       VALUES (?, ?, ?, ?)`
    )
    .bind(await hashToken(token), email, name, now + TOKEN_MINUTES * 60 * 1000)
    .run()
  return token
}

// dropLoginToken removes a token whose email never went out, so it does not
// count against the address.
export async function dropLoginToken(db: D1Database, token: string) {
  await db
    .prepare('DELETE FROM login_tokens WHERE token_hash = ?')
    .bind(await hashToken(token))
    .run()
}

// spendLoginToken marks an unused, unexpired token as used and returns its
// email and name. One UPDATE, so two clicks on the same link cannot both sign
// in.
export async function spendLoginToken(db: D1Database, token: string) {
  const now = Date.now()
  return db
    .prepare(
      `UPDATE login_tokens SET used_at = ?
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?
       RETURNING email, name`
    )
    .bind(now, await hashToken(token), now)
    .first<{ email: string; name: string | null }>()
}

// findUserId returns the account id for the address. Accounts from the OAuth
// days match by email too, the oldest first.
export async function findUserId(db: D1Database, email: string) {
  const row = await db
    .prepare(
      'SELECT id FROM users WHERE lower(email) = ? ORDER BY created_at LIMIT 1'
    )
    .bind(email)
    .first<{ id: string }>()
  return row?.id ?? null
}

export async function findOrCreateUser(
  db: D1Database,
  email: string,
  name: string | null
) {
  const existing = await findUserId(db, email)
  if (existing) return existing

  const id = crypto.randomUUID()
  await db
    .prepare(
      `INSERT INTO users (id, email, name, provider, provider_id)
       VALUES (?, ?, ?, 'email', ?)`
    )
    .bind(id, email, name, email)
    .run()
  return id
}

export async function createSession(context: APIContext, userId: string) {
  const db = env.DB!
  const id = crypto.randomUUID()
  const expires = Date.now() + SESSION_DAYS * 86400 * 1000
  await db
    .prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(id, userId, expires)
    .run()
  return cookie(
    SESSION_COOKIE,
    await seal(id, secret()),
    SESSION_DAYS * 86400,
    context.url
  )
}

export async function getUser(context: APIContext): Promise<User | null> {
  const db = env.DB
  if (!db) return null

  const raw = readCookie(context.request.headers.get('cookie'), SESSION_COOKIE)
  if (!raw) return null

  let sessionId: string | null = null
  try {
    sessionId = await unseal(raw, secret())
  } catch {
    return null // AUTH_SECRET not set
  }
  if (!sessionId) return null

  // A DB error here would 500 the page for anyone holding a cookie.
  let row: (User & { expires_at: number }) | null = null
  try {
    row = await db
      .prepare(
        `SELECT u.id, u.email, u.name, u.avatar_url, u.plan, s.expires_at
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.id = ?`
      )
      .bind(sessionId)
      .first<User & { expires_at: number }>()
  } catch (error) {
    console.error('Failed to read session:', error)
    return null
  }

  if (!row) return null
  if (row.expires_at < Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run()
    return null
  }
  const { expires_at: _drop, ...user } = row
  return user
}

export async function destroySession(context: APIContext) {
  const db = env.DB
  const raw = readCookie(context.request.headers.get('cookie'), SESSION_COOKIE)
  if (db && raw) {
    try {
      const id = await unseal(raw, secret())
      if (id)
        await db.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
    } catch {}
  }
  return cookie(SESSION_COOKIE, '', 0, context.url)
}
