import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { normalizeEmail, normalizeName } from '@/utils/emailLogin.js'
import { createLoginToken, dropLoginToken, findUser } from '@/utils/auth'
import { MAILS, canSendMail, sendMail } from '@/utils/mail'
import { RATE_LIMITS, getClientIP } from '@/utils/rateLimiter'

// Emails a link from the sign-in or the sign-up form. Every valid address gets
// the same answer, so neither form tells who has an account. The email does.
export const POST: APIRoute = async (context) => {
  const form = await context.request.formData().catch(() => null)
  const signUp = form?.get('intent') === 'signup'
  const page = signUp ? '/signup' : '/login'
  const back = (query: string) => context.redirect(`${page}?${query}`, 302)

  const email = normalizeEmail(form?.get('email'))
  if (!email) return back('error=invalid_email')
  const name = signUp ? normalizeName(form?.get('name')) : null
  if (signUp && !name) return back('error=invalid_name')

  const db = env.DB
  if (!db || !canSendMail()) return back('error=email_unavailable')

  const limit = await RATE_LIMITS.SIGN_IN_EMAILS.checkLimit(
    env.RATE_LIMITER,
    getClientIP(context.request)
  )
  if (!limit.allowed) return back('error=too_many')

  // The request origin, so a link asked for on a preview opens that preview.
  const origin = context.url.origin
  const user = await findUser(db, email)

  if (!signUp && !user) {
    const sent = await sendMail(email, MAILS.noAccount, `${origin}/signup`)
    return back(sent ? 'sent=1' : 'error=send_failed')
  }

  const token = await createLoginToken(db, email, user ? null : name)
  if (!token) return back('error=too_many')

  const link = new URL('/login/verify', origin)
  link.searchParams.set('token', token)
  const mail = !signUp
    ? MAILS.signIn
    : user
      ? MAILS.alreadyRegistered
      : MAILS.signUp
  // The greeting uses the name on the account. A name typed into the sign-up
  // form could be anything, sent to anyone's address.
  if (!(await sendMail(email, mail, link.href, user?.name))) {
    await dropLoginToken(db, token)
    return back('error=send_failed')
  }

  return back('sent=1')
}

export const prerender = false
