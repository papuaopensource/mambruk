import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deletionStatements } from '../src/utils/deletion.js'

const USER = { id: 'u1', email: 'Daniel@Example.com' }
const NOW = 1_780_000_000_000

test('deletionStatements removes the page, its aliases and retires the handle', () => {
  const statements = deletionStatements(USER, 'daniel', NOW)
  const sql = statements.map(([text]) => text)
  assert.deepEqual(statements[0], [
    'DELETE FROM links WHERE handle = ?',
    'daniel',
  ])
  assert.ok(
    statements.some(
      ([text, handle, at]) =>
        text.startsWith('INSERT OR IGNORE INTO retired_handles') &&
        handle === 'daniel' &&
        at === NOW
    )
  )
  assert.ok(
    sql.indexOf('DELETE FROM page_links WHERE handle = ?') <
      sql.indexOf('DELETE FROM pages WHERE handle = ?')
  )
})

test('deletionStatements removes root links, tokens and sessions before the user', () => {
  const statements = deletionStatements(USER, null, NOW)
  assert.ok(statements.every(([text]) => !text.includes('handle')))
  assert.deepEqual(statements.at(-1), ['DELETE FROM users WHERE id = ?', 'u1'])
  assert.ok(
    statements.some(
      ([text, id]) =>
        text === 'DELETE FROM links WHERE user_id = ?' && id === 'u1'
    )
  )
  const tokens = statements.find(([text]) => text.includes('login_tokens'))
  assert.deepEqual(tokens?.slice(1), ['u1', 'daniel@example.com'])
  assert.ok(
    statements.some(
      ([text]) => text === 'DELETE FROM sessions WHERE user_id = ?'
    )
  )
})
