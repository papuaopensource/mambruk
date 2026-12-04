# Security

## Secrets

- `.env` and `.dev.vars` stay out of the repository. Check with
  `git check-ignore .env`.
- Set production secrets with `wrangler pages secret put`, which prompts. Never
  pass a secret as an argument or pipe it from `echo`.
- Do not print secrets, tokens or session ids, or write them to files or logs.
- Production `AUTH_SECRET` differs from the local one. Rotating it ends every
  session.
- Do not send the user's email address to external services.

## Email sign-in

- A sign-in token is 32 random bytes. D1 keeps its SHA-256, never the token.
- Opening the link spends nothing. The button's POST spends it in one `UPDATE`,
  so a mail scanner cannot use it up and a double click cannot sign in twice.
- Astro's origin check rejects cross-site form posts, so a stranger's link
  cannot be posted from another site to sign someone into the stranger's
  account. Keep `security.checkOrigin` on.
- The sign-in and get started forms answer the same for every valid address,
  so they do not show who has an account. The email says which case it was.
- Sending is limited per IP, and to three live links per address.
- Never log a sign-in link or the body of a Resend error, which can echo the
  address.

## Input

- Every target URL goes through `urlValidator.ts`: `http` and `https` only, no
  nested shorteners, no raw IP hosts.
- Colors are `#rrggbb` only, because they go into a style attribute.
- Handles, aliases and codes are checked against their shapes in `code.js`;
  handles also against the reserved words.

## Ownership

- Every write under a handle checks `pages.user_id` against the session user;
  another user's handle answers 403.
- `/api/account/*` takes the user from the session and never from the form.

## Account settings

- An email change finishes from a link sent to the new address, so a stolen
  session alone cannot move the account. The old address gets a notice, and
  every other session ends.
- The email change form answers the same whether the new address has an
  account. The email to that address says which case it was.
- Emails to an address that is not confirmed yet greet no one by name, since
  the name is free text that could carry spam.
- Deleting an account needs the account's email typed in. The handle is
  retired for good, so nobody can take over links already shared under it.
- Ask before deleting rows, pages or Cloudflare resources the user made.
