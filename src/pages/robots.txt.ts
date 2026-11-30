import type { APIRoute } from 'astro'
import { SITE } from '@/utils/site'

// Sign in and get started stay open to crawlers, so they see the noindex that
// a blocked page cannot show.
export const GET: APIRoute = () =>
  new Response(
    [
      'User-agent: *',
      'Disallow: /api/',
      'Disallow: /dashboard',
      'Disallow: /settings',
      'Disallow: /login/verify',
      '',
      `Sitemap: ${new URL('/sitemap.xml', SITE).href}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  )

export const prerender = true
