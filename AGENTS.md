# Agent notes

## Checks

- While editing, run one test file: `pnpm --filter @present/figure exec vitest run src/<path>`.
- Before pushing, run `pnpm test`.
- After changing windows, IPC, saving or presenting, run `pnpm desktop test:e2e`.
- Commits already run format, lint and typecheck, so don't run them again just before.

## Where code goes

- `packages/figure`: the figure language, animation and editing logic.
- `packages/config`: reading and checking YAML.
- `packages/core`: page and camera logic.
- `apps/desktop/src/{main,renderer,shared}/features/<feature>`: the app.
- Put logic in a package when it doesn't need the app. Keep each spec beside its source.
- If lint rejects an import, move the code. Don't disable the rule.
- Before adding a shape, animation, editing command or config key, read its recipe in `docs/extension-recipes.md`.

## Tests

- Test what callers or users observe, not internals. A test must fail when behavior breaks and pass when only internals change.
- Take expected values from the requirement, not from the code's output.
- Use `it.each` when only inputs and outputs differ.
- Extend a test before adding one. Use e2e only for what needs the real app.
- Keep a helper inside its spec. Once several specs need it, move it to the package's `src/fixtures`, or `e2e/helpers` for e2e tests.

## Traps

- After changing the YAML format, update its schema with the command under "A config key" in `docs/extension-recipes.md`.
- User-facing text goes in `apps/desktop/src/shared/i18n/en`.
