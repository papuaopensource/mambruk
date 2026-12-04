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
  photo_missing: 'Choose a photo to upload.',
  photo_type: 'Use a PNG, JPEG or WebP image.',
  photo_size: 'That photo is over 1 MB. Pick a smaller one.',
  photo_failed: 'The photo could not be saved. Try again in a moment.',
  photo_too_many: 'Too many photo changes. Try again in an hour.',
  delete_failed: 'Your account could not be deleted. Try again in a moment.',
}
