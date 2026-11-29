import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, mailHtml } from '../src/utils/mailHtml.js'

const MAIL = {
  subject: 'Sign in to Mambruk',
  intro: 'Open this link to sign in.',
  action: 'Sign in to Mambruk',
  outro: 'The link works once.',
}

test('escapeHtml escapes markup and quotes', () => {
  assert.equal(
    escapeHtml(`<a href="x" onclick='y'>&`),
    '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;'
  )
})

test('mailHtml puts the link in the button and as plain text', () => {
  const link = 'https://mambr.uk/login/verify?token=abc&x=1'
  const html = mailHtml(MAIL, link)
  const escaped = 'https://mambr.uk/login/verify?token=abc&amp;x=1'
  assert.equal(html.split(`href="${escaped}"`).length - 1, 2)
  assert.ok(html.includes(MAIL.intro))
  assert.ok(!html.includes('token=abc&x'))
})

test('mailHtml cannot break out of the href', () => {
  const html = mailHtml(MAIL, 'https://mambr.uk/"><script>alert(1)</script>')
  assert.ok(!html.includes('<script>'))
})
