import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderSitemap } from '../src/utils/sitemap.js'

test('renderSitemap lists each address in its own loc', () => {
  const xml = renderSitemap(['https://mambr.uk/', 'https://mambr.uk/@daniel'])
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n'))
  assert.ok(
    xml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
  )
  assert.equal(xml.split('<url>').length - 1, 2)
  assert.ok(xml.includes('<loc>https://mambr.uk/@daniel</loc>'))
  assert.ok(xml.trimEnd().endsWith('</urlset>'))
})

test('renderSitemap escapes characters that would break the XML', () => {
  const xml = renderSitemap(["https://mambr.uk/?a=1&b='<2>'"])
  assert.ok(
    xml.includes('<loc>https://mambr.uk/?a=1&amp;b=&apos;&lt;2&gt;&apos;</loc>')
  )
})
