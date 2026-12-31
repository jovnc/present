# Figure benchmarks

These time the figure engine on generated figures, without the app or a window. They run only when you ask: `pnpm test` and CI skip them, and no time fails a run.

Run every command from the repository root.

## Time the current code

```sh
pnpm --filter @present/figure exec vite build --ssr src/index.ts --outDir bench/out/after
pnpm --filter @present/figure exec vitest bench --reporter=default -t normal
```

Build again after each change to `src`. The benchmark times the build because running the source through Vitest makes drawing a frame about four times slower than it is in a build.

`-t` picks what to run. Leave it out to run every size, which takes about a minute per build.

| Size     | Boxes | Steps | Objects |
| -------- | ----- | ----- | ------- |
| `small`  | 12    | 6     | 46      |
| `normal` | 80    | 40    | 250     |
| `large`  | 160   | 80    | 490     |

`-t "normal > edit"` runs only the edits, and `-t "normal > play"` only the frame.

## Compare before and after

Each folder in `bench/out` is one version, and all of them are timed in the same run. Commit your change, then build both versions:

```sh
git switch --detach $(git merge-base origin/main HEAD)
pnpm --filter @present/figure exec vite build --ssr src/index.ts --outDir bench/out/before
git switch -
pnpm --filter @present/figure exec vite build --ssr src/index.ts --outDir bench/out/after
pnpm --filter @present/figure exec vitest bench --reporter=default -t normal
```

Run `pnpm install` after each switch if the lockfile differs. The older version must have every function that `workloads.ts` calls. Git ignores `bench/out`. Delete `packages/figure/bench/out/before` when you finish comparing.

## Read the results

Times are in milliseconds for one run of the workload, and `hz` is runs per second. Each workload warms up for at least 0.3 seconds, then runs for at least 1 second and 20 times.

- Close other heavy programs first. On a busy computer, two builds of the same code have differed by as much as two times, even in `min`.
- Compare `min` first, then `p75`. Other programs on the computer slow `mean`, `hz` and the higher percentiles, so ignore the `fastest` and `slowest` labels when the versions are close.
- Treat a difference as real only if it shows up again in a second run and is larger than the difference between two builds of the same code.
- Compare numbers only from the same computer and the same run.

Before timing, each workload checks that it gives the right result, such as a moved box landing where it was dropped. A workload that stops working fails instead of looking fast.
