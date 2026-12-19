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
