# Project

## Overview

Mambruk is a URL shortener and link-in-bio pages, run by Papua Open Source at
`mambr.uk`.

- Astro 7, `output: 'server'`, adapter `@astrojs/cloudflare`, dev and preview
  in workerd
- Cloudflare Workers, D1 (`DB`) for data, KV (`RATE_LIMITER`) for rate limiting,
  R2 (`AVATARS`) for bio page photos
- Tailwind CSS 4 through `@tailwindcss/vite`, theme in `src/styles/global.css`
- TypeScript strict; plain `.js` for logic that tests import
- `tsc` reads `.astro` files through `@astrojs/ts-content-mapper`, which needs
  TypeScript 7.1 or later. The mapper runs code from `node_modules`, so
  `pnpm check` passes `--runExternalCode`. `astro check` does not run on
  TypeScript 7.
- `pnpm` 9, Node 22.23.4+

## Repository Layout

```
.agent/                      working notes for coding agents
src/pages/
  index.astro                landing: shorten form and bio page entry
  404.astro                  unknown codes, handles and paths
  about, contact, help,      text pages, written against what the code does
  privacy, terms .astro
  palette.astro              site colors, noindex, not linked
  [code].astro               /{code}, countdown for anonymous links, else 302
  r/[code].astro             legacy /r/{code}, same handler
  @[handle].astro            bio page from D1
  @[handle]/[alias].astro    /@handle/alias, a short link under a handle
  login.astro                sign in, asks for an email address
  login/verify.astro         landing page of the emailed sign-in link
  signup.astro               get started, asks for a name and an email
  dashboard/index.astro      dashboard, needs a session
  settings/index.astro       account settings, needs a session
  settings/email.astro       landing page of the email change link
  app.ts                     legacy /app, 301 to /dashboard
  robots.txt.ts              crawler rules, prerendered
  sitemap.xml.ts             text pages and published bio pages
  api/shorten.ts             anonymous shortening
  api/links.ts               add, update and delete aliases under a handle
  api/pages.ts               claim and edit a bio page
  api/page-links.ts          links on a bio page
  api/auth/                  send the sign-in email, spend its token, logout
  api/account/               name, photo, email change, sessions, delete,
                             export
src/utils/
  redirect.ts                shared redirect logic
  code.js                    code shape and generation
  session.js                 HMAC-signed session cookie
  auth.ts                    sign-in tokens, sessions, user lookup
  account.ts                 email change, deletion and export queries
  deletion.js                what deleting an account removes, in order
  avatar.js                  bio page photo type, path and R2 key
  formErrors.ts              wording of the ?error= codes
  emailLogin.js              email, name and token shapes, token hash
  mail.ts                    sign-in emails through Resend
  theme.js                   bio page themes and colors
  sitemap.js                 sitemap XML
  icons.js                   named icon map
  urlValidator.ts            target URL checks
  rateLimiter.ts             sliding window over KV
  site.ts                    public address, from `site` in astro.config.mjs
src/styles/global.css        Tailwind entry and theme
src/components/, src/layouts/  InfoPage.astro wraps the text pages, AuthPage.astro
                             the sign-in, get started and verify pages
public/assets/               logo, favicons
schema.sql                   shape of a fresh database
migrations/                  one-offs for existing databases
test/                        node --test files
```

## Environment Variables

Local values go in `.env` (template `.env.example`); production values are
Worker secrets (`wrangler secret put`).

```
AUTH_SECRET            signs the session cookie, 32+ characters
RESEND_API_KEY         sends the sign-in emails
EMAIL_FROM             optional sender, Mambruk <no-reply@mambr.uk> when empty
```

## Development Commands

```sh
pnpm install
pnpm dev                 # astro dev with local D1, KV and R2 in .wrangler/state
pnpm test                # node --test test/*.test.mjs
pnpm check               # astro sync, then tsc on .ts and .astro
pnpm build
pnpm preview             # astro preview, the built Worker in workerd
pnpm format              # prettier --write
pnpm format:check
pnpm types               # regenerate worker-configuration.d.ts
```

Apply the schema to the local database once:

```sh
pnpm dlx wrangler d1 execute mambruk-db --local --file=./schema.sql
```

Run `pnpm types` again after `wrangler.toml` or `.env.example` gains a binding
or a variable.

`.env` is read once at startup. Restart `pnpm dev` after editing it, or sessions
fail as if the cookie were bad. Open `localhost`, not `127.0.0.1`: the sign-in
link follows the origin it was asked for on.
