// Sign-in and sign-up emails through the Resend API.
import { env as workerEnv } from 'cloudflare:workers'
import { TOKEN_MINUTES } from './emailLogin.js'
import { mailHtml, mailText } from './mailHtml.js'

// An unset secret is undefined at runtime, whatever wrangler types says.
const env = workerEnv as unknown as Record<string, string | undefined>

// mambr.uk is the domain verified at Resend. EMAIL_FROM overrides it locally.
const FROM = 'Mambruk <no-reply@mambr.uk>'

type Mail = { subject: string; intro: string; action: string; outro: string }

const EXPIRES = `The link works once and expires in ${TOKEN_MINUTES} minutes.`

// What each form sends, by whether the address has an account. The pages
// answer the same either way, so the email is where the two cases differ.
export const MAILS = {
  signIn: {
    subject: 'Sign in to Mambruk',
    intro: 'Open this link to sign in to Mambruk.',
    action: 'Sign in to Mambruk',
    outro: `${EXPIRES} If you did not ask to sign in, you can ignore this email.`,
  },
  noAccount: {
    subject: 'No Mambruk account for this address',
    intro:
      'Someone asked to sign in to Mambruk with this address, but it has no account yet. You can make one here.',
    action: 'Get started',
    outro: 'If it was not you, you can ignore this email.',
  },
  signUp: {
    subject: 'Finish creating your Mambruk account',
    intro: 'Open this link to finish creating your Mambruk account.',
    action: 'Create my account',
    outro: `${EXPIRES} If you did not ask for an account, you can ignore this email.`,
  },
  alreadyRegistered: {
    subject: 'Sign in to Mambruk',
    intro:
      'You already have a Mambruk account with this address, so there is nothing to create. Open this link to sign in.',
    action: 'Sign in to Mambruk',
    outro: `${EXPIRES} If you did not ask for this, you can ignore this email.`,
  },
  // From /settings, to the new address. It is not confirmed yet, so these two
  // greet no one by name.
  emailChange: {
    subject: 'Confirm your new email for Mambruk',
    intro: 'Open this link to use this address for your Mambruk account.',
    action: 'Confirm new email',
    outro: `${EXPIRES} If you did not ask for this, you can ignore this email and nothing changes.`,
  },
  emailInUse: {
    subject: 'This address already has a Mambruk account',
    intro:
      'Someone asked to move a Mambruk account to this address, but another account already uses it, so nothing changed. You can sign in to that account here.',
    action: 'Sign in to Mambruk',
    outro: 'If it was not you, you can ignore this email.',
  },
  // To the old address once the change is done.
  emailChanged: {
    subject: 'Your Mambruk email address changed',
    intro:
      'The email address on your Mambruk account was just changed. From now on, you sign in with the new address.',
    action: 'Contact us',
    outro:
      'If you made this change, there is nothing to do. If you did not, contact us right away.',
  },
} satisfies Record<string, Mail>

export function canSendMail() {
  return Boolean(env.RESEND_API_KEY)
}

// sendMail sends one of MAILS with its link and reports whether Resend took it.
// name greets the reader, and only comes from an existing account.
export async function sendMail(
  to: string,
  mail: Mail,
  link: string,
  name?: string | null
) {
  const key = env.RESEND_API_KEY
  if (!key) return false

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'User-Agent': 'mambruk',
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM || FROM,
      to,
      subject: mail.subject,
      text: mailText(mail, link, name),
      html: mailHtml(mail, link, name),
    }),
  }).catch(() => null)

  if (!response?.ok) {
    // The error name, not the body, which can echo the address back.
    const body = await response?.json<{ name?: string }>().catch(() => null)
    console.error(
      `Resend refused the email: status=${response?.status} error=${body?.name}`
    )
    return false
  }
  return true
}
