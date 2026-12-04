import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { getUser } from '@/utils/auth'
import {
  AVATAR_MAX_BYTES,
  avatarKey,
  avatarPath,
  photoType,
} from '@/utils/avatar.js'
import { RATE_LIMITS } from '@/utils/rateLimiter'

// Uploads or removes the bio page photo, checked again on the server.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const bucket = env.AVATARS
  const user = await getUser(context)
  if (!user) return context.redirect('/login', 302)
  const back = (query: string) =>
    context.redirect(`/dashboard?${query}#photo`, 302)
  if (!db || !bucket) return back('error=photo_failed')

  const page = await db
    .prepare('SELECT handle, avatar_url FROM pages WHERE user_id = ?')
    .bind(user.id)
    .first<{ handle: string; avatar_url: string | null }>()
  if (!page) return back('error=photo_failed')

  const limit = await RATE_LIMITS.PHOTO_UPLOADS.checkLimit(
    env.RATE_LIMITER,
    user.id
  )
  if (!limit.allowed) return back('error=photo_too_many')

  const form = await context.request.formData().catch(() => null)
  let url: string | null = null
  if (form?.get('intent') !== 'remove') {
    const file = form?.get('photo')
    if (!(file instanceof File) || file.size === 0) {
      return back('error=photo_missing')
    }
    if (file.size > AVATAR_MAX_BYTES) return back('error=photo_size')
    const bytes = new Uint8Array(await file.arrayBuffer())
    const kind = photoType(bytes)
    if (!kind) return back('error=photo_type')

    url = avatarPath(page.handle, crypto.randomUUID(), kind.ext)
    try {
      await bucket.put(url.slice(1), bytes, {
        httpMetadata: { contentType: kind.type },
      })
    } catch (error) {
      console.error('Failed to store photo:', error)
      return back('error=photo_failed')
    }
  }

  await db
    .prepare('UPDATE pages SET avatar_url = ? WHERE handle = ? AND user_id = ?')
    .bind(url, page.handle, user.id)
    .run()

  // A failed delete only leaves the old file as an orphan.
  const old = avatarKey(page.avatar_url)
  if (old) {
    await bucket.delete(old).catch((error: unknown) => {
      console.error('Failed to delete old photo:', error)
    })
  }

  return back(url ? 'done=photo' : 'done=photo_removed')
}

export const prerender = false
