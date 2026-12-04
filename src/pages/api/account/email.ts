import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { normalizeEmail, sameEmail } from '@/utils/emailLogin.js'
import {
  createLoginToken,
  dropLoginToken,
  findUser,
  getUser,
} from '@/utils/auth'
import { MAILS, canSendMail, sendMail } from '@/utils/mail'
import { RATE_LIMITS, getClientIP } from '@/utils/rateLimiter'

// Emails a link to the new address. The change waits for that link, so only
// someone who reads the new address can finish it. The answer is the same
// whether the address is free, so the form does not tell who has an account.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)
  const back = (query: string) => context.redirect(`/settings?${query}`, 302)

  const form = await context.request.formData().catch(() => null)
  const email = normalizeEmail(form?.get('email'))
  if (!email) return back('error=invalid_email')
  if (sameEmail(email, user.email)) return back('error=same_email')
  if (!canSendMail()) return back('error=email_unavailable')

  const limit = await RATE_LIMITS.SIGN_IN_EMAILS.checkLimit(
    env.RATE_LIMITER,
    getClientIP(context.request)
  )
  if (!limit.allowed) return back('error=too_many')

  const origin = context.url.origin
  if (await findUser(db, email)) {
    const sent = await sendMail(email, MAILS.emailInUse, `${origin}/login`)
    return back(sent ? 'done=email_sent' : 'error=send_failed')
  }

  const token = await createLoginToken(db, email, null, user.id)
  if (!token) return back('error=too_many')

  const link = new URL('/settings/email', origin)
  link.searchParams.set('token', token)
  if (!(await sendMail(email, MAILS.emailChange, link.href))) {
    await dropLoginToken(db, token)
    return back('error=send_failed')
  }
  return back('done=email_sent')
}

export const prerender = false
