# Present

Present is a modern presentation tool built for teaching.

## Tech stack

- **App:** [Electron](https://www.electronjs.org/), packaged with [Electron Forge](https://www.electronforge.io/) and bundled with [Vite](https://vite.dev/)
- **UI:** [React](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), and [shadcn/ui](https://ui.shadcn.com/) on [Base UI](https://base-ui.com/)
- **Language:** [TypeScript](https://www.typescriptlang.org/), with [Zod](https://zod.dev/) to validate messages between the main and renderer processes
- **Testing:** [Vitest](https://vitest.dev/) for unit tests and [Playwright](https://playwright.dev/) for end-to-end tests
- **Tooling:** [pnpm](https://pnpm.io/) workspaces, [oxlint](https://oxc.rs/docs/guide/usage/linter), [oxfmt](https://oxc.rs/docs/guide/usage/formatter), and [Lefthook](https://lefthook.dev/) with [commitlint](https://commitlint.js.org/) for Git hooks

## Quick start

You'll need:

- Node.js, at the version in [`.nvmrc`](.nvmrc)
- pnpm, at the version in the `packageManager` field of [`package.json`](package.json)

Clone the repo, install dependencies, and start the app:

```sh
git clone https://github.com/jovnc/present.git
cd present
nvm use
pnpm install
pnpm desktop start
```

## Writing a presentation

A presentation is a YAML file of steps. For autocomplete and checks as you type in VS Code, install the [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml) and start the file with:

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/jovnc/present/main/packages/config/schema.json
steps:
  - page: report.html
  - camera: { name: chart, box: [10, 55, 40] }
  - camera: { to: bottom, entrance: fade }
  - page: { to: results.html, entrance: load }
  - page:
      to: code.html
      entrance: push
      from: left
```

The schema is generated from the config's own schema; `pnpm --filter @present/config test -u` updates it.

## Scripts

Run a script in [`scripts/`](scripts) from the repo root with `pnpm scripts <script-name> <args>`. Paths are relative to the repo root.

- `pnpm scripts migrate-yaml <presentation.yaml>...` rewrites presentations in the old format in place: `zoom` becomes `camera`, a zoom area's name moves inside it, a `rect` becomes a `box` (16:9) or a `fit`, and a step's `entrance` and `from` move into its `page`. It warns about anything present can't show yet, by line, and leaves it as it is.
