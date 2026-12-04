import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { destroySession, getUser } from '@/utils/auth'
import { deleteAccount } from '@/utils/account'
import { sameEmail } from '@/utils/emailLogin.js'

// Deletes the account and everything under it, once the user has typed the
// account's email address.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)

  const form = await context.request.formData().catch(() => null)
  if (!sameEmail(form?.get('confirm'), user.email)) {
    return context.redirect('/settings?error=confirm_mismatch', 302)
  }

  try {
    await deleteAccount(db, user, env.AVATARS)
  } catch (error) {
    console.error('Failed to delete account:', error)
    return context.redirect('/settings?error=delete_failed', 302)
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: '/login?notice=account_deleted',
      'Set-Cookie': await destroySession(context),
    },
  })
}

export const prerender = false
