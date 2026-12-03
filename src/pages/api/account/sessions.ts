import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { currentSessionId, endSessions, getUser } from '@/utils/auth'

// Signs the account out on every other device, keeping this session.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)

  await endSessions(db, user.id, await currentSessionId(context))
  return context.redirect('/settings?done=sessions', 302)
}

export const prerender = false
