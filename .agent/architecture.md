# Architecture

## URL Namespace

```
/{code}              countdown page for anonymous links, else 302
/r/{code}            legacy alias of /{code}, kept so old links work
/@{handle}           bio page
/@{handle}/{alias}   short link owned by a handle
/avatars/{handle}/*  bio page photos from R2, cached for a year
/api/*               JSON API
/login               sign in, 302 to /dashboard when signed in
/login/verify        landing page of the emailed sign-in link
/signup              get started, 302 to /dashboard when signed in
/dashboard           dashboard, 302 to /login without a session
/settings            account settings, 302 to /login without a session
/settings/email      landing page of the emailed email change link
/app                 301 to /dashboard, kept so old links work
/about, /contact,    text pages on src/layouts/InfoPage.astro
/help, /privacy,
/terms
/palette             site colors, noindex, not linked
/robots.txt          crawler rules, built at build time
/sitemap.xml         text pages and published bio pages from D1
```

`@` keeps handles and root codes apart. Handles skip the reserved words in
`code.js`, such as `api`, `app` and `r`.

## Rules

- An anonymous short link renders `RedirectPage.astro`, the target with a 3
  second countdown, then `location.replace`, or a meta refresh without JS. An
  alias or a link with an owner answers a plain 302 instead. Every open counts
  as a click, kept alive with `locals.cfContext.waitUntil`.
- Other redirects are 302. A 301 is cached by browsers, so a target could never
  change. The one 301 is `/app`, a route that moved for good.
- Link previews use `/assets/og.png`, 1200×630, unless a page passes its own
  image, such as a bio photo, which gets the small card. Pages behind
  `AuthPage.astro`, the dashboard, the redirect countdown and `/palette` are
  noindex.
- A custom root code needs a session and passes `isCustomCode` in `code.js`,
  which keeps reserved words off the root. `links.user_id` records the owner.
- Unknown codes, aliases and handles call `rewrite('/404')`. The page keeps the
  URL and `src/pages/404.astro` sets the 404 status.
- Check the code's shape with `code.js` before any D1 query, so `/favicon.ico`
  and friends cost nothing.
- Addresses shown on pages and in Open Graph tags come from `site` in
  `astro.config.mjs`, through `src/utils/site.ts`, so they read `mambr.uk` on
  any origin. The emailed sign-in link keeps the request origin, so a link asked
  for on a preview opens that preview.
- Bindings and secrets come from `env` in `cloudflare:workers`. A missing
  binding degrades: no `DB` returns 503, no `RATE_LIMITER` lets the request
  through, no `RESEND_API_KEY` turns email sign-in off with a message.
- No `[env.*]` blocks in `wrangler.toml`: environments do not inherit bindings.
- One shared helper per job in `src/utils/`. Extend it before writing a second.
- No auth or ORM library. Sessions are an HMAC-signed cookie holding an id; the
  row lives in D1.

## Auth

Sign-in is a one-time link sent by email, with no password and no OAuth.
`/login` (email) and `/signup` (name and email) both post to `/api/auth/email`
with an `intent`. Both answer "check your email" for every valid address, and
the email differs instead, from `MAILS` in `mail.ts`: a sign-in for an address
without an account gets a pointer to `/signup`, a sign-up for a known address
gets a plain sign-in link. Otherwise the route stores the SHA-256 of a random
token in `login_tokens` for 15 minutes, with the name for a new account, and
sends `/login/verify?token=...` through Resend. The link is built from the
request origin, so it works on any origin. Opening it only shows a button,
since mail scanners follow links. The button posts to `/api/auth/verify`, which
spends the token in one `UPDATE`, finds or creates the user by email, writes a
`sessions` row and sets an `HttpOnly; Secure; SameSite=Lax` cookie, then sends
the user to `/dashboard`. A failure goes back to the form with `?error={code}`,
and `AuthPage.astro` words the known codes.

A session rolls. `getUser` pushes a session past half of its 30 days to 30 days
from now, never past 90 days from `created_at`, and sends the same cookie with
the new `Max-Age` through `context.cookies`. The rule is `renewedExpiry` in
`session.js`. A component renders after the headers went out, so `SiteHeader`
calls `getUser` with `renew: false`.

Ownership lives in `pages.user_id`. Every write under a handle checks it.

## Account Settings

`/settings` posts each form to its own route in `/api/account/`, which reads
the user from the session and comes back with `?done=` or `?error=`. The page
and `AuthPage.astro` word the error codes from `FORM_ERRORS` in
`formErrors.ts`.

- **Email change.** A new address gets a link from `login_tokens` with
  `purpose = 'email_change'` and the account in `user_id`. A sign-in link and
  an email change link never spend for each other. An address that already has
  an account gets `MAILS.emailInUse` instead, and the form answers the same
  either way. The link opens `/settings/email`, whose button posts to
  `/api/account/confirm-email`. That route works without a session, checks
  again that the address is free, ends every other session, and sends
  `MAILS.emailChanged` to the old address.
- **Deletion.** The user types the account's email. `deletionStatements` in
  `deletion.js` lists what goes, in one D1 batch: aliases, buttons and page
  under the handle, root links, tokens, sessions, then the user. The handle
  goes to `retired_handles`, and `api/pages.ts` refuses it from then on, so
  links shared under `/@handle` never open someone else's page.
- **Export.** `GET /api/account/export` downloads the account, page, buttons,
  aliases and links as JSON.

## Bio Page Photos

The dashboard crops the photo to a 400×400 WebP in the browser, which drops
EXIF, and posts it to `/api/pages/avatar`. The route checks the owner, a rate
limit per user, at most 1 MB, and PNG, JPEG or WebP by the first bytes with
`photoType` in `avatar.js`. The file goes to the `AVATARS` R2 bucket under a
new path per upload, `pages.avatar_url` points to it, and the old file is
deleted. `intent=remove` clears the photo. Deleting the account deletes the
photo too. Paths outside `/avatars/`, such as the seeded files in `/assets`,
never touch R2.

## Adding A Route

1. Add the file under `src/pages/`. Server routes set `prerender = false`.
2. Put logic that needs a test in plain `.js` under `src/utils/`.
3. Read the user with the helper in `auth.ts`; reject before touching D1.
4. Add a new top-level path segment to the reserved words in `code.js`.
