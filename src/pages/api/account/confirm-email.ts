import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { isToken } from '@/utils/emailLogin.js'
import {
  currentSessionId,
  endSessions,
  getUser,
  spendLoginToken,
} from '@/utils/auth'
import { changeEmail } from '@/utils/account'
import { MAILS, sendMail } from '@/utils/mail'

// Spends the link from /settings/email and moves the account to the new
// address. Every other session ends, and the old address gets a notice. The
// link may be opened on a device that is not signed in, so it works without a
// session.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  if (!db) return context.redirect('/login?error=email_unavailable', 302)

  const current = await getUser(context)
  const fail = (error: string) =>
    context.redirect(`${current ? '/settings' : '/login'}?error=${error}`, 302)

  const form = await context.request.formData().catch(() => null)
  const token = form?.get('token')
  if (!isToken(token)) return fail('link_invalid')

  const spent = await spendLoginToken(db, token, 'email_change')
  if (!spent?.user_id) return fail('link_invalid')

  const changed = await changeEmail(db, spent.user_id, spent.email)
  if (!changed) return fail('link_invalid')
  if (changed === 'taken') return fail('email_taken')

  const here = current?.id === spent.user_id
  await endSessions(
    db,
    spent.user_id,
    here ? await currentSessionId(context) : null
  )
  // The change stands even when the notice does not go out.
  await sendMail(
    changed.email,
    MAILS.emailChanged,
    `${context.url.origin}/contact`,
    changed.name
  )

  return context.redirect(
    here ? '/settings?done=email' : '/login?notice=email_changed',
    302
  )
}

export const prerender = false
