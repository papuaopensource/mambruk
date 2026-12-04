<p align="center"><img src="public/assets/mambruk.svg" alt="Mambruk" width="160"></p>

# Mambruk

[![CI](https://github.com/papuaopensource/mambruk/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/papuaopensource/mambruk/actions/workflows/ci.yml)
[![CodeQL](https://github.com/papuaopensource/mambruk/actions/workflows/codeql.yml/badge.svg?branch=master)](https://github.com/papuaopensource/mambruk/actions/workflows/codeql.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/papuaopensource/mambruk/badge)](https://scorecard.dev/viewer/?uri=github.com/papuaopensource/mambruk)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

> An open-source URL shortener and link-in-bio platform.

Built and run by [Papua Open Source](https://papuaopensource.org). Live at
[mambr.uk](https://mambr.uk).

## About

Mambruk puts short links and link-in-bio pages under one account and one
domain. Short links live at `mambr.uk/{code}`, bio pages at
`mambr.uk/@{handle}`.

Every feature is free, and there are no ads.

## Features

**Short links**

- Shorten any URL without an account.
- Sign in to pick your own code and manage your links from the dashboard.
- See how many times each link was opened.
- Links made without an account open after a short page that shows where they go.

**Bio pages**

- One page at `mambr.uk/@handle`, with sections, icons and a description per link.
- Upload a photo, pick a style and a theme, or set your own colors.
- Short aliases under your handle, such as `mambr.uk/@handle/alias`.

**Sign-in and safety**

- Sign in with a one-time link sent by email, no password needed.
- Rate limits, and checks that refuse unsafe targets and links to other shorteners.

## Stack

| Part        | Uses                                                               |
| ----------- | ------------------------------------------------------------------ |
| Framework   | Astro 7 and TypeScript, server rendered with `@astrojs/cloudflare` |
| Styling     | Tailwind CSS 4                                                     |
| Hosting     | Cloudflare Workers                                                 |
| Database    | Cloudflare D1 (SQLite)                                             |
| Rate limits | Cloudflare KV                                                      |
| Photos      | Cloudflare R2                                                      |
| Email       | Resend                                                             |
| Tooling     | Wrangler and pnpm                                                  |

## Getting Started

```sh
pnpm install
cp .env.example .env
pnpm dlx wrangler d1 execute mambruk-db --local --file=./schema.sql
pnpm dev
```

Before opening a pull request:

```sh
pnpm format:check
pnpm check
pnpm test
pnpm build
```

Pull requests go to `staging`, which deploys a preview for review. Merging
`staging` into `master` deploys to production.

## Contributing

Bug reports, feature ideas and pull requests are welcome. See
[CONTRIBUTING.md](CONTRIBUTING.md) to get started and
[SECURITY.md](SECURITY.md) to report a vulnerability. Other ways to reach us are
on the [Contact page](https://mambr.uk/contact).

## License

MIT License. See the [LICENSE](LICENSE) file for details.
