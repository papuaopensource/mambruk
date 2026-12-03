import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  seal,
  unseal,
  readCookie,
  renewedExpiry,
  SESSION_DAYS,
  SESSION_MAX_DAYS,
} from '../src/utils/session.js'

const SECRET = 'test-secret'

test('unseal returns the value sealed with the same key', async () => {
  const token = await seal('session-123', SECRET)
  assert.equal(await unseal(token, SECRET), 'session-123')
})

test('unseal rejects forged signatures and other keys', async () => {
  const token = await seal('session-123', SECRET)
  assert.equal(await unseal(token, 'kunci-lain'), null)
  assert.equal(await unseal(token.slice(0, -1) + 'A', SECRET), null)
  assert.equal(await unseal('session-999.' + token.split('.')[1], SECRET), null)
  assert.equal(await unseal('no-dot', SECRET), null)
  assert.equal(await unseal(null, SECRET), null)
})

test('readCookie matches the exact cookie name only', async () => {
  const header = 'other=1; mambruk_session=abc.def; mambruk_session_x=zzz'
  assert.equal(readCookie(header, 'mambruk_session'), 'abc.def')
  assert.equal(readCookie('', 'mambruk_session'), null)
  assert.equal(readCookie(undefined, 'mambruk_session'), null)
})

const DAY = 24 * 60 * 60 * 1000
const SIGN_IN = Date.UTC(2026, 11, 1)

test('renewedExpiry leaves a session alone in the first half of its life', () => {
  const expiresAt = SIGN_IN + SESSION_DAYS * DAY
  assert.equal(renewedExpiry(SIGN_IN, expiresAt, SIGN_IN + DAY), null)
  assert.equal(renewedExpiry(SIGN_IN, expiresAt, SIGN_IN + 14.9 * DAY), null)
})

test('renewedExpiry pushes a session past halfway to 30 days from now', () => {
  const expiresAt = SIGN_IN + SESSION_DAYS * DAY
  const now = SIGN_IN + 16 * DAY
  assert.equal(renewedExpiry(SIGN_IN, expiresAt, now), now + SESSION_DAYS * DAY)
})

test('renewedExpiry never goes past 90 days from sign-in', () => {
  const cap = SIGN_IN + SESSION_MAX_DAYS * DAY
  const now = SIGN_IN + 80 * DAY
  assert.equal(renewedExpiry(SIGN_IN, SIGN_IN + 90 * DAY - 5 * DAY, now), cap)
  assert.equal(renewedExpiry(SIGN_IN, cap, SIGN_IN + 85 * DAY), null)
})
