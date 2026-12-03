// Email sign-in tokens, addresses and names. Plain JS so node --test can import
// it.
import { base64url } from './session.js'

export const TOKEN_MINUTES = 15
export const NAME_MAX = 80

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// 32 random bytes in base64url, without padding.
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

// normalizeEmail returns the trimmed, lowercased address, or null.
/** @param {unknown} value @returns {string | null} */
export function normalizeEmail(value) {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  return email.length <= 254 && EMAIL_RE.test(email) ? email : null
}

// sameEmail tells whether a typed address is the account's, ignoring case and
// spaces around it.
/** @param {unknown} typed @param {string} email */
export function sameEmail(typed, email) {
  return normalizeEmail(typed) === email.trim().toLowerCase()
}

// normalizeName collapses whitespace and returns the name, or null when it is
// empty or longer than NAME_MAX.
/** @param {unknown} value @returns {string | null} */
export function normalizeName(value) {
  if (typeof value !== 'string') return null
  const name = value.trim().replace(/\s+/g, ' ')
  return name.length > 0 && name.length <= NAME_MAX ? name : null
}

export function newToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)))
}

/** @param {unknown} value @returns {value is string} */
export function isToken(value) {
  return typeof value === 'string' && TOKEN_RE.test(value)
}

// hashToken is what D1 keeps, so a leaked table holds no working links.
/** @param {string} token @returns {Promise<string>} */
export async function hashToken(token) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token)
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}
