// Bodies of the sign-in emails, HTML and plain text. Plain JS so node --test
// can import it. Inline styles and tables, since Gmail and Outlook drop <style>
// and most CSS.

const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const HELP = 'https://mambr.uk/help'
const TAGLINE = 'Free short links and bio pages'
const AUTOMATIC =
  'This email was sent automatically, so there is no need to reply.'

// Site colors from global.css, written out since email has no CSS variables
const NAVY = '#2c3752' // goura-900
const TAGLINE_INK = '#c9d5ea' // goura-200
const LINK = '#435b93' // goura-600
const INK = '#0f1727' // neutral-900
const MUTED = '#6c7384' // neutral-500
const FOOTER_INK = '#4a5263' // neutral-600
const SHELL = '#f4f5f7' // neutral-100
const LINE = '#e3e5e9' // neutral-200

/** @param {string} value */
export function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const copyright = () => `© ${new Date().getUTCFullYear()} Papua Open Source`

/**
 * @typedef {{ subject: string, intro: string, action: string, outro: string }} Mail
 */

/**
 * @param {Mail} mail
 * @param {string} link
 * @param {string | null} [name] the name on the account, when there is one
 */
export function mailText(mail, link, name) {
  return [
    `Hi ${name || 'there'},`,
    mail.intro,
    `${mail.action}: ${link}`,
    mail.outro,
    `Need help? ${HELP}\n${AUTOMATIC}`,
    copyright(),
  ].join('\n\n')
}

/**
 * @param {Mail} mail
 * @param {string} link
 * @param {string | null} [name] the name on the account, when there is one
 */
export function mailHtml(mail, link, name) {
  const [subject, intro, action, outro, url] = [
    mail.subject,
    mail.intro,
    mail.action,
    mail.outro,
    link,
  ].map(escapeHtml)
  const greeting = name
    ? `Hi <strong>${escapeHtml(name)}</strong>,`
    : 'Hi there,'

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${intro}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${SHELL};font-family:${FONT};">
<tr><td style="padding:20px 20px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="background:${NAVY};padding:28px 24px;">
<p style="margin:0;font-size:28px;line-height:34px;font-weight:700;color:#ffffff;">Mambruk</p>
<p style="margin:10px 0 0;font-size:12px;line-height:16px;letter-spacing:3px;text-transform:uppercase;color:${TAGLINE_INK};">${TAGLINE}</p>
</td></tr>
<tr><td style="background:#ffffff;padding:32px 24px;color:${INK};">
<p style="margin:0;font-size:16px;line-height:26px;">${greeting}</p>
<p style="margin:16px 0 0;font-size:16px;line-height:26px;">${intro}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 0;"><tr><td style="background:${NAVY};border-radius:8px;">
<a href="${url}" style="display:inline-block;padding:14px 28px;font-size:16px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">${action}</a>
</td></tr></table>
<p style="margin:28px 0 0;font-size:14px;line-height:22px;color:${MUTED};">Button not working? Copy this link into your browser:<br><a href="${url}" style="color:${LINK};word-break:break-all;">${url}</a></p>
<hr style="margin:24px 0;border:0;border-top:1px solid ${LINE};">
<p style="margin:0;font-size:14px;line-height:22px;color:${MUTED};">${outro}</p>
</td></tr>
</table>
</td></tr>
<tr><td align="center" style="padding:24px 20px;font-size:14px;line-height:22px;color:${MUTED};">
Need help? Visit <a href="${HELP}" style="color:${INK};font-weight:700;text-decoration:none;">Mambruk Help</a><br>
<em>${AUTOMATIC}</em>
</td></tr>
<tr><td align="center" style="background:${LINE};padding:24px 20px;">
<p style="margin:0;font-size:22px;line-height:28px;font-weight:700;color:${MUTED};">Mambruk</p>
<p style="margin:8px 0 0;font-size:13px;line-height:20px;color:${FOOTER_INK};">${escapeHtml(copyright())}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}
