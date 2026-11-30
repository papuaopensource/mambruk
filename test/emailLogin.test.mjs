import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeEmail,
  normalizeName,
  newToken,
  isToken,
  hashToken,
  sameEmail,
  NAME_MAX,
} from '../src/utils/emailLogin.js'

test('normalizeEmail trims and lowercases a valid address', () => {
  assert.equal(normalizeEmail('  Ana@Example.COM '), 'ana@example.com')
  assert.equal(
    normalizeEmail('a.b+tag@sub.example.org'),
    'a.b+tag@sub.example.org'
  )
})

test('normalizeEmail rejects anything that is not an address', () => {
  for (const value of [
    '',
    'ana',
    'ana@',
    '@example.com',
    'ana@example',
    'a na@example.com',
    'ana@@example.com',
    `${'a'.repeat(250)}@example.com`,
    null,
    undefined,
    42,
  ]) {
    assert.equal(normalizeEmail(value), null, String(value))
  }
})

test('normalizeName collapses whitespace and keeps the name', () => {
  assert.equal(normalizeName('  Ana   Wenda\n'), 'Ana Wenda')
  assert.equal(normalizeName('x'.repeat(NAME_MAX)), 'x'.repeat(NAME_MAX))
})

test('normalizeName rejects empty and overlong names', () => {
  for (const value of ['', '   ', 'x'.repeat(NAME_MAX + 1), null, 7]) {
    assert.equal(normalizeName(value), null, String(value))
  }
})

test('newToken gives a fresh token in the expected shape', () => {
  const a = newToken()
  const b = newToken()
  assert.ok(isToken(a))
  assert.ok(isToken(b))
  assert.notEqual(a, b)
})

test('isToken rejects other shapes before they reach D1', () => {
  for (const value of [
    '',
    'abc',
    'a'.repeat(42),
    'a'.repeat(44),
    `${'a'.repeat(42)}=`,
    `${'a'.repeat(42)}.`,
    null,
  ]) {
    assert.equal(isToken(value), false, String(value))
  }
})

test('hashToken is SHA-256 in hex', async () => {
  assert.equal(
    await hashToken('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  )
  assert.notEqual(await hashToken('abd'), await hashToken('abc'))
})

test('sameEmail matches the account address however it is typed', () => {
  assert.ok(sameEmail('  Ana@Example.com ', 'ana@example.com'))
  assert.ok(sameEmail('ana@example.com', 'Ana@Example.COM'))
  assert.ok(!sameEmail('ana@example.org', 'ana@example.com'))
  assert.ok(!sameEmail('', 'ana@example.com'))
  assert.ok(!sameEmail(null, 'ana@example.com'))
})
