import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { isToken } from '@/utils/emailLogin.js'
import { createSession, findOrCreateUser, spendLoginToken } from '@/utils/auth'

// Spends the token from /login/verify and signs the user in.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  if (!db) return context.redirect('/login?error=email_unavailable', 302)

  const form = await context.request.formData().catch(() => null)
  const token = form?.get('token')
  if (!isToken(token)) return context.redirect('/login?error=link_invalid', 302)

  const spent = await spendLoginToken(db, token)
  if (!spent) return context.redirect('/login?error=link_invalid', 302)

  const userId = await findOrCreateUser(db, spent.email, spent.name)
  return new Response(null, {
    status: 302,
    headers: {
      Location: '/dashboard',
      'Set-Cookie': await createSession(context, userId),
    },
  })
}

export const prerender = false
