# Agent notes

## Checks

- While editing, run one test file: `pnpm --filter @present/figure exec vitest run src/<path>`.
- Before pushing, run `pnpm test`.
- After changing windows, IPC, saving or presenting, run `pnpm desktop test:e2e`.
- Commits already run format, lint and typecheck, so don't run them again just before.

## Where code goes

- `packages/figure`: the figure language, animation and editing logic.
- `packages/core`: page and camera logic.
- `apps/desktop/src/{main,renderer,shared}/features/<feature>`: the app.
- Put logic in a package when it doesn't need the app. Keep each spec beside its source.
- Keep React hooks in a `hooks/` folder under their owning feature or panel. The same import rules apply.
- If lint rejects an import, move the code. Don't disable the rule.

## Tests

Before writing a test, name the bug it would catch, then take the first row that fits. A bug fix or a review finding goes through the same table.

| The bug                                                                                                            | Test                                                     |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| The compiler, lint or another test catches it                                                                      | None                                                     |
| You'd see it while using the app, such as layout, colour or which panel opens, or it needs a rare mix of UI states | None. Check it in the running app                        |
| Logic gets an input or edge case wrong, such as parsing, timing or rewriting a figure's code                       | Unit test, in an existing table where one fits           |
| A core flow stops working from end to end: editing, saving, presenting, web pages or the packaged app              | Extend that flow's e2e test. Add one only for a new flow |

- Needing the real app is not enough for an e2e test, since everything on screen needs it.
- Test what callers or users observe, not internals. A test must fail when behavior breaks and pass when only internals change.
- Take expected values from the requirement, not from the code's output.
- For hook logic, use `renderHook` and put `// @vitest-environment jsdom` at the top of the spec.
- Use `it.each` when only inputs and outputs differ.
- Keep a helper inside its spec. Once several specs need it, move it to the package's `src/fixtures`, or `e2e/helpers` for e2e tests.

## Traps

- User-facing text goes in `apps/desktop/src/shared/i18n/en`.
