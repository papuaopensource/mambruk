import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { SITE } from '@/utils/site'
import { renderSitemap } from '@/utils/sitemap.js'

// Pages worth finding in search. @astrojs/sitemap lists prerendered routes, so
// it would miss the bio pages in D1.
const PAGES = ['/', '/about', '/help', '/contact', '/privacy', '/terms']

export const GET: APIRoute = async () => {
  const db = env.DB
  if (!db) return new Response('Service unavailable', { status: 503 })

  const { results } = await db
    .prepare('SELECT handle FROM pages WHERE published = 1 ORDER BY handle')
    .all<{ handle: string }>()
  const paths = [...PAGES, ...results.map(({ handle }) => `/@${handle}`)]

  return new Response(
    renderSitemap(paths.map((path) => new URL(path, SITE).href)),
    {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  )
}

export const prerender = false
