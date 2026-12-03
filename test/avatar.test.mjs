import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avatarKey, avatarPath, photoType } from '../src/utils/avatar.js'

const bytes = (...b) => new Uint8Array([...b, ...new Array(16).fill(0)])

test('photoType knows PNG, JPEG and WebP by their first bytes', () => {
  assert.equal(
    photoType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.type,
    'image/png'
  )
  assert.equal(photoType(bytes(0xff, 0xd8, 0xff, 0xe0))?.ext, 'jpg')
  const webp = bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50)
  assert.equal(photoType(webp)?.type, 'image/webp')
})

test('photoType refuses SVG, GIF, other RIFF files and empty input', () => {
  const svg = new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg">'
  )
  assert.equal(photoType(svg), null)
  assert.equal(photoType(new TextEncoder().encode('GIF89a')), null)
  const wav = bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45)
  assert.equal(photoType(wav), null)
  assert.equal(photoType(new Uint8Array()), null)
})

test('avatarKey maps a stored path back to its R2 key, and nothing else', () => {
  const path = avatarPath('papua', 'abc-123', 'webp')
  assert.equal(path, '/avatars/papua/abc-123.webp')
  assert.equal(avatarKey(path), 'avatars/papua/abc-123.webp')
  assert.equal(avatarKey('/assets/pos-logo.png'), null)
  assert.equal(avatarKey('https://avatars.githubusercontent.com/u/1'), null)
  assert.equal(avatarKey('/avatars/../secret.webp'), null)
  assert.equal(avatarKey(null), null)
})
