// HTML body of the sign-in emails. Plain JS so node --test can import it.
// Inline styles and tables, since Gmail and Outlook drop <style> and most CSS.

const LOGO = 'https://mambr.uk/assets/logo.png'
const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"

/** @param {string} value */
export function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/**
 * @param {{ subject: string, intro: string, action: string, outro: string }} mail
 * @param {string} link
 */
export function mailHtml(mail, link) {
  const [subject, intro, action, outro, url] = [
    mail.subject,
    mail.intro,
    mail.action,
    mail.outro,
    link,
  ].map(escapeHtml)

  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e5e5e5;border-radius:12px;font-family:${FONT};color:#171717;">
<tr><td align="center" style="padding:32px 32px 0;">
<img src="${LOGO}" width="64" height="64" alt="Mambruk" style="display:block;border:0;">
</td></tr>
<tr><td style="padding:24px 32px 0;">
<h1 style="margin:0;font-size:20px;line-height:28px;font-weight:600;">${subject}</h1>
<p style="margin:12px 0 0;font-size:15px;line-height:24px;color:#404040;">${intro}</p>
</td></tr>
<tr><td align="center" style="padding:24px 32px;">
<a href="${url}" style="display:inline-block;padding:12px 24px;background:#2c3752;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:999px;">${action}</a>
</td></tr>
<tr><td style="padding:0 32px 32px;">
<p style="margin:0;font-size:13px;line-height:20px;color:#737373;">${outro}</p>
<p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#737373;">If the button does not work, open this link:<br><a href="${url}" style="color:#435b93;word-break:break-all;">${url}</a></p>
</td></tr>
</table>
<p style="margin:16px 0 0;font-family:${FONT};font-size:12px;line-height:18px;color:#a1a1a1;">
Mambruk by <a href="https://papuaopensource.org" style="color:#a1a1a1;">Papua Open Source</a><br>
<a href="https://mambr.uk" style="color:#a1a1a1;">mambr.uk</a> &nbsp;|&nbsp; <a href="https://mambr.uk/privacy" style="color:#a1a1a1;">Privacy</a>
</p>
</td></tr>
</table>
</body>
</html>`
}
