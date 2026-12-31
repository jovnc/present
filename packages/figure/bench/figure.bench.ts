import { describe, expect, test } from "vitest";

import type { Size } from "./generate";
import { type Engine, openFigure, WORKLOADS } from "./workloads";

declare global {
  interface ImportMeta {
    glob: (files: string) => Record<string, () => Promise<Engine>>;
  }
}

const SIZES: Record<string, Size> = {
  small: { boxes: 12, steps: 6 },
  normal: { boxes: 80, steps: 40 },
  large: { boxes: 160, steps: 80 },
};
const MEASURING = { warmupTime: 300, warmupIterations: 5, time: 1000, iterations: 20 };

const builds = Object.entries(import.meta.glob("./out/*/index.js"));
if (builds.length === 0) throw new Error("Build the engine first: see bench/README.md");

describe.each(Object.entries(SIZES))("%s", (_, size) => {
  test.for(Object.entries(WORKLOADS))(
    "%s",
    { timeout: 120_000 },
    async ([, prepare], { bench }) => {
      const [first, ...others] = await Promise.all(
        builds.map(async ([path, load]) => {
          const engine = { ...(await load()) };
          const { run, isRight } = prepare(openFigure(engine, size));
          expect(isRight()).toBe(true);
          return bench(path.split("/")[2] ?? path, run);
        }),
      );
      if (first && others.length > 0) await bench.compare(first, ...others, MEASURING);
      else await first?.run(MEASURING);
    },
  );
});
