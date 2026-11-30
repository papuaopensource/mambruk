import { test } from 'node:test'
import assert from 'node:assert/strict'
import { escapeHtml, mailHtml, mailText } from '../src/utils/mailHtml.js'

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

test('mailHtml greets the account name, escaped, or no one in particular', () => {
  const link = 'https://mambr.uk/login/verify?token=abc'
  assert.ok(
    mailHtml(MAIL, link, 'Theis').includes('Hi <strong>Theis</strong>,')
  )
  assert.ok(mailHtml(MAIL, link, '<b>x</b>').includes('&lt;b&gt;x&lt;/b&gt;'))
  assert.ok(mailHtml(MAIL, link).includes('Hi there,'))
  assert.ok(mailHtml(MAIL, link, null).includes('Hi there,'))
})

test('mailHtml ends with help, the no-reply note and the copyright', () => {
  const html = mailHtml(MAIL, 'https://mambr.uk/x')
  const year = new Date().getUTCFullYear()
  assert.ok(html.includes('href="https://mambr.uk/help"'))
  assert.ok(html.includes('no need to reply'))
  assert.ok(html.includes(`© ${year} Papua Open Source`))
})

test('mailText carries the same parts in plain text', () => {
  const link = 'https://mambr.uk/login/verify?token=abc&x=1'
  const text = mailText(MAIL, link, 'Theis')
  assert.ok(text.startsWith('Hi Theis,\n\n'))
  assert.ok(text.includes(`${MAIL.action}: ${link}`))
  assert.ok(text.includes(MAIL.outro))
  assert.match(text, /^Need help\? https:\/\/mambr\.uk\/help$/m)
  assert.ok(mailText(MAIL, link).startsWith('Hi there,'))
})
