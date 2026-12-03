// How pages word the ?error= codes the auth and account routes send back, so a
// page never shows a raw code.
import { NAME_MAX } from './emailLogin.js'

export const FORM_ERRORS: Record<string, string> = {
  invalid_email: 'Enter a valid email address.',
  invalid_name: `Enter your name, up to ${NAME_MAX} characters.`,
  same_email: 'That is already your email address.',
  email_unavailable: 'Emails are not going out right now. Try again later.',
  too_many: 'Too many emails asked for. Wait a few minutes and try again.',
  send_failed: 'The email could not be sent. Try again in a moment.',
  link_invalid: 'That link has expired or was already used. Ask for a new one.',
  email_taken:
    'That address now belongs to another account, so your email did not change.',
  confirm_mismatch: 'Type the email address of this account to delete it.',
  delete_failed: 'Your account could not be deleted. Try again in a moment.',
}
