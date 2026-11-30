// Sitemap XML. Plain JS so node --test can import it.

/** @type {Record<string, string>} */
const ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

/** @param {string[]} urls absolute addresses, one <url> each */
export function renderSitemap(urls) {
  const entries = urls.map(
    (url) =>
      `  <url><loc>${url.replace(/[&<>"']/g, (c) => ENTITIES[c])}</loc></url>`
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
}
