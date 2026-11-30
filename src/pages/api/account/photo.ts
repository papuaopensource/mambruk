import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { getUser } from '@/utils/auth'

// Removes the profile photo an account brought from GitHub or Google.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)

  await db
    .prepare('UPDATE users SET avatar_url = NULL WHERE id = ?')
    .bind(user.id)
    .run()
  return context.redirect('/settings?done=photo', 302)
}

export const prerender = false
