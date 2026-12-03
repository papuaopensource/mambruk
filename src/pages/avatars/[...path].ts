import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { avatarKey } from '@/utils/avatar.js'

// Serves bio page photos from R2, cached for a year since paths never repeat.
export const GET: APIRoute = async ({ url }) => {
  const key = avatarKey(url.pathname)
  const object = key ? await env.AVATARS?.get(key) : null
  if (!object) return new Response('Not found', { status: 404 })

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'image/webp',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      ETag: object.httpEtag,
    },
  })
}

export const prerender = false
