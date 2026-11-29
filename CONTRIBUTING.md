# Contributing to Mambruk

Bug reports, feature ideas and pull requests are welcome. A good place to start
is an issue labelled `good first issue` or `bug`. If something is unclear, ask
on the issue.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Creating an issue

- Open the **Issues** tab and click **New issue**.
- Give it a clear title. Say what you expected, what happened and how to
  reproduce it: the page, the link you used and the browser.
- To work on an issue, comment on it and wait for a maintainer to assign it.

Report security problems privately instead, as described in
[SECURITY.md](SECURITY.md).

## Setting up

You need Node.js 22 and pnpm.

```sh
git clone git@github.com:<your-account>/mambruk.git
cd mambruk
pnpm install
cp .env.example .env
pnpm dlx wrangler d1 execute mambruk-db --local --file=./schema.sql
pnpm dev
```

The app runs at <http://localhost:4321> with a local D1 database and the seeded
`@papuaopensource` bio page.

## Working on an issue

Create one branch per issue from `staging`:

```sh
git switch staging
git switch -c fix/short-description
```

Keep the change small and focused on the issue. UI copy is in English.

Before opening a pull request, run:

```sh
pnpm format:check
pnpm check
pnpm test
pnpm build
```

## Commit messages

Commits follow [Conventional Commits](https://www.conventionalcommits.org/), and
a hook checks the first line:

```text
type(scope): description
```

- **Type**: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`,
  `ci`, `build` or `revert`.
- **Scope**, optional: `auth`, `bio`, `shortener`, `dashboard` or `db`.
- **Description**: lowercase, imperative, no trailing period, at most 72
  characters.

One logical change per commit, for example `fix(bio): keep the theme on save`.

## Pull requests

Push your branch to your fork and open a pull request against `staging`. Describe
what changed and how you tested it, and link the issue (`Closes #12`).

`staging` deploys a preview for review. A pull request merges once a maintainer
other than its author approves it and the checks pass. Merging `staging` into
`master` deploys to production at [mambr.uk](https://mambr.uk).

## AI-assisted contributions

AI tools are welcome. The person who opens the pull request answers for all of
it: read and understand every change, test it, and check that the tool's terms
allow contributing its output under the MIT license. `AGENTS.md` and `.agent/`
hold the project context for coding agents.
