// Signed session cookie and how long a session lives. Plain JS so node --test
// can import it directly.

const encoder = new TextEncoder()

export const SESSION_DAYS = 30
// The hard limit from sign-in, however often the session is used.
export const SESSION_MAX_DAYS = 90
const DAY_MS = 24 * 60 * 60 * 1000

// renewedExpiry gives a session in use its new expiry, or null to leave it as
// it is. It renews past half of its life, to SESSION_DAYS from now and never
// past SESSION_MAX_DAYS from sign-in. Waiting for the halfway point keeps it to
// about one write per session every two weeks.
/**
 * @param {number} createdAt
 * @param {number} expiresAt
 * @param {number} now
 * @returns {number | null}
 */
export function renewedExpiry(createdAt, expiresAt, now) {
  if (now < expiresAt - (SESSION_DAYS / 2) * DAY_MS) return null
  const renewed = Math.min(
    now + SESSION_DAYS * DAY_MS,
    createdAt + SESSION_MAX_DAYS * DAY_MS
  )
  return renewed > expiresAt ? renewed : null
}

export function base64url(bytes) {
  let binary = ''
  for (const b of new Uint8Array(bytes)) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function hmac(value, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  return base64url(await crypto.subtle.sign('HMAC', key, encoder.encode(value)))
}

// equals compares in constant time.
function equals(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function seal(value, secret) {
  return `${value}.${await hmac(value, secret)}`
}

export async function unseal(token, secret) {
  if (typeof token !== 'string') return null
  const cut = token.lastIndexOf('.')
  if (cut < 1) return null
  const value = token.slice(0, cut)
  return equals(token.slice(cut + 1), await hmac(value, secret)) ? value : null
}

export function readCookie(header, name) {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return rest.join('=')
  }
  return null
}
