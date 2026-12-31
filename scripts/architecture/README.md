# Architecture report

Prints a Markdown report on the size, change history and imports of the app's TypeScript.

```sh
node scripts/architecture/main.ts                      # the last 90 days, 10 rows a table
node scripts/architecture/main.ts --days 30 --top 20
```

It needs `pnpm install` first. It changes nothing and sets no limits: use it to choose where to look, not to pass or fail a change.

## What it measures

**Production files** are the `.ts` and `.tsx` files git tracks under `apps/*/src` and `packages/*/src`, without specs, fixtures and `.d.ts` files. Sizes and imports come from the files on disk, and history from the current branch.

| Part                 | Meaning                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lines                | Lines that aren't blank, comments included.                                                                                                             |
| Commits              | Commits that changed the file or folder, merges left out. Days count back from the latest commit, so running it later gives the same numbers.           |
| Hotspots             | Commits × lines. Large files that keep changing are where a split is most likely to pay off.                                                            |
| Runtime imports      | Imports that remain in the built code, including `import()` and `import { type A }`.                                                                    |
| Type-only imports    | `import type`, `export type … from` and `import("…").A`, which the build removes.                                                                       |
| Cycles               | Groups of files that can all reach each other through imports. The second list includes any runtime cycles from the first.                              |
| Changes across files | How many production files each commit changed. Many wide commits suggest one change needs edits in many places.                                         |
| Changed together     | Pairs with no import between them that shared at least two commits. A commit of n files adds 1 ÷ (n − 1) to a pair's rank, so small commits count most. |

## Limits

- In a shallow clone the oldest commit appears to add every file, so it is left out and the report says history is missing. CI checks out one commit by default, which leaves no history to report.
- A file keeps its commits through a rename only when git sees the two versions as similar. A move without edits isn't counted as a change.
- Each commit counts once. If pull requests are squashed, that is once per pull request, however large.
- An import from a package counts towards its `index.ts`, not the file behind it.
- `import.meta.glob`, assets and imports TypeScript can't resolve are left out.
- New files make every number look busier: writing a feature for the first time touches many files too.
