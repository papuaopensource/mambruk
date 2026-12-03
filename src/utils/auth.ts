import type { APIContext } from 'astro'
import { env as workerEnv } from 'cloudflare:workers'
import {
  SESSION_DAYS,
  readCookie,
  renewedExpiry,
  seal,
  unseal,
} from './session.js'
import { TOKEN_MINUTES, hashToken, newToken } from './emailLogin.js'

export const SESSION_COOKIE = 'mambruk_session'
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

// What an emailed link does. A token spends for its own purpose and no other.
type Purpose = 'signin' | 'email_change'

// createLoginToken stores a new token for the address and returns it, or null
// when the address already holds LINKS_PER_EMAIL live links. name is for an
// account a sign-in link creates. userId makes it an email change link, with
// email as the new address.
export async function createLoginToken(
  db: D1Database,
  email: string,
  name: string | null,
  userId: string | null = null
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
  const purpose: Purpose = userId ? 'email_change' : 'signin'
  await db
    .prepare(
      `INSERT INTO login_tokens
         (token_hash, email, name, expires_at, purpose, user_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(
      await hashToken(token),
      email,
      name,
      now + TOKEN_MINUTES * 60 * 1000,
      purpose,
      userId
    )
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

// spendLoginToken marks an unused, unexpired token of that purpose as used and
// returns its email, name and user. One UPDATE, so two clicks on the same link
// cannot both go through.
export async function spendLoginToken(
  db: D1Database,
  token: string,
  purpose: Purpose = 'signin'
) {
  const now = Date.now()
  return db
    .prepare(
      `UPDATE login_tokens SET used_at = ?
       WHERE token_hash = ? AND purpose = ? AND used_at IS NULL
         AND expires_at > ?
       RETURNING email, name, user_id`
    )
    .bind(now, await hashToken(token), purpose, now)
    .first<{ email: string; name: string | null; user_id: string | null }>()
}

// findUser returns the account for the address. Accounts from the OAuth days
// match by email too, the oldest first.
export async function findUser(db: D1Database, email: string) {
  return db
    .prepare(
      'SELECT id, name FROM users WHERE lower(email) = ? ORDER BY created_at LIMIT 1'
    )
    .bind(email)
    .first<{ id: string; name: string | null }>()
}

export async function findOrCreateUser(
  db: D1Database,
  email: string,
  name: string | null
) {
  const existing = await findUser(db, email)
  if (existing) return existing.id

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
  const now = Date.now()
  await db
    .prepare(
      'INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
    )
    .bind(id, userId, now + SESSION_DAYS * 86400 * 1000, now)
    .run()
  return cookie(
    SESSION_COOKIE,
    await seal(id, secret()),
    SESSION_DAYS * 86400,
    context.url
  )
}

// currentSessionId reads the session id from the signed cookie, or null.
export async function currentSessionId(context: APIContext) {
  const raw = readCookie(context.request.headers.get('cookie'), SESSION_COOKIE)
  if (!raw) return null
  try {
    return await unseal(raw, secret())
  } catch {
    return null // AUTH_SECRET not set
  }
}

type Session = { expires_at: number; created_at: number }

// getUser reads the signed-in user and renews a session in use, see
// renewedExpiry in session.js. A component renders after the response headers
// went out, so it passes renew false, since its cookie would never arrive.
export async function getUser(
  context: APIContext,
  { renew = true } = {}
): Promise<User | null> {
  const db = env.DB
  if (!db) return null

  const sessionId = await currentSessionId(context)
  if (!sessionId) return null

  // A DB error here would 500 the page for anyone holding a cookie.
  let row: (User & Session) | null = null
  try {
    row = await db
      .prepare(
        `SELECT u.id, u.email, u.name, u.avatar_url, u.plan, s.expires_at,
           s.created_at
         FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.id = ?`
      )
      .bind(sessionId)
      .first<User & Session>()
  } catch (error) {
    console.error('Failed to read session:', error)
    return null
  }

  if (!row) return null
  const now = Date.now()
  if (row.expires_at < now) {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(sessionId).run()
    return null
  }
  if (renew) await renewSession(context, db, sessionId, row, now)
  const { expires_at: _expires, created_at: _created, ...user } = row
  return user
}

// renewSession moves the session's expiry and sends the same cookie with the
// new Max-Age. Sealing is deterministic, so the cookie value stays the same. A
// failure leaves the session as it was.
async function renewSession(
  context: APIContext,
  db: D1Database,
  id: string,
  session: Session,
  now: number
) {
  const expiresAt = renewedExpiry(session.created_at, session.expires_at, now)
  if (!expiresAt) return
  try {
    await db
      .prepare('UPDATE sessions SET expires_at = ? WHERE id = ?')
      .bind(expiresAt, id)
      .run()
    // The attributes of cookie() above
    context.cookies.set(SESSION_COOKIE, await seal(id, secret()), {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: context.url.protocol === 'https:',
      maxAge: Math.floor((expiresAt - now) / 1000),
    })
  } catch (error) {
    console.error('Failed to renew session:', error)
  }
}

export async function destroySession(context: APIContext) {
  const db = env.DB
  const id = await currentSessionId(context)
  if (db && id) {
    try {
      await db.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run()
    } catch {}
  }
  return cookie(SESSION_COOKIE, '', 0, context.url)
}

// endSessions signs the user out everywhere but the session in keep, or
// everywhere when keep is null.
export async function endSessions(
  db: D1Database,
  userId: string,
  keep: string | null
) {
  await db
    .prepare('DELETE FROM sessions WHERE user_id = ? AND id IS NOT ?')
    .bind(userId, keep)
    .run()
}

export async function countSessions(db: D1Database, userId: string) {
  const row = await db
    .prepare(
      'SELECT COUNT(*) AS count FROM sessions WHERE user_id = ? AND expires_at > ?'
    )
    .bind(userId, Date.now())
    .first<{ count: number }>()
  return row?.count ?? 0
}
