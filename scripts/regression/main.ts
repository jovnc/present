import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import { createJiti } from "jiti";

import { generated, OPERATIONS, type Trial } from "./cases";
import { checkEngine, compare, reduce } from "./compare";

const MAX_EXAMPLES = 10;
const root = resolve(import.meta.dirname, "../..");
const jiti = createJiti(import.meta.url);

function revision(ref: string) {
  return execFileSync("git", ["rev-parse", "--verify", "--end-of-options", ref + "^{commit}"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

async function load(folder: string, sha: string) {
  const archive = execFileSync("git", ["archive", sha, "packages/figure/src"], {
    cwd: root,
    maxBuffer: 32 * 1024 * 1024,
  });
  execFileSync("tar", ["-x", "-C", folder], { input: archive });
  const pkg = join(folder, "packages/figure");
  symlinkSync(join(root, "packages/figure/node_modules"), join(pkg, "node_modules"), "junction");
  const engine = await jiti.import(join(pkg, "src/index.ts"));
  checkEngine(engine, sha);
  return engine;
}

function number(value: string, min: number) {
  const parsed = Number(value);
  if (!/^\d+$/.test(value) || parsed < min || parsed > 0xffffffff)
    throw new Error(`Expected an integer from ${min} to 4294967295, got ${value}`);
  return parsed;
}

async function main() {
  const { values } = parseArgs({
    options: {
      base: { type: "string" },
      head: { type: "string", default: "HEAD" },
      seed: { type: "string", default: "1234" },
      cases: { type: "string", default: "1000" },
      case: { type: "string" },
    },
  });
  const seed = number(values.seed, 0);
  const cases = number(values.cases, 1);
  const single = values.case === undefined ? undefined : number(values.case, 0);
  const head = revision(values.head);
  const base = revision(values.base ?? head + "^");
  const replay = `pnpm scripts regression --base ${base} --head ${head} --seed ${seed}`;
  console.log(replay, single === undefined ? `--cases ${cases}` : `--case ${single}`);
  const first = mkdtempSync(join(tmpdir(), "figure-base-"));
  const second = mkdtempSync(join(tmpdir(), "figure-head-"));
  try {
    const before = await load(first, base);
    const after = await load(second, head);
    const groups = new Map<string, number>();
    let changed = 0;
    let count = 0;
    function check(label: string, trial: Trial) {
      count++;
      try {
        const result = compare(before, after, trial);
        if (result === "invalid") throw new Error("Input rejected by both revisions");
        if (!result.length) return;
        changed++;
        const seen = new Set<string>();
        for (const change of result) {
          const group = trial.operation + " " + change.path.replace(/\.\d+(?=\.|$)/g, "[]");
          if (seen.has(group)) continue;
          seen.add(group);
          const previous = groups.get(group) ?? 0;
          groups.set(group, previous + 1);
          if (previous || groups.size > MAX_EXAMPLES) continue;
          const small = reduce(before, after, trial, change);
          console.error(`Behaviour changed in ${label}`, change);
          console.error(
            `${small.operation} (pick ${small.pick}, amount ${small.amount})\n${small.source}`,
          );
        }
      } catch (error) {
        console.error(label, trial);
        throw error;
      }
    }
    if (single === undefined) {
      const folder = join(second, "packages/figure/src/fixtures");
      const fixtures = readdirSync(folder)
        .filter((name) => name.endsWith(".figure"))
        .toSorted();
      if (!fixtures.length) throw new Error("No fixture figures found");
      for (const name of fixtures) {
        const source = readFileSync(join(folder, name), "utf8");
        for (const operation of OPERATIONS) {
          check(name, { source, operation, pick: seed, amount: 3 });
        }
      }
    }
    const start = single ?? 0;
    const end = single === undefined ? cases : single + 1;
    for (let i = start; i < end; i++) {
      check(`${replay} --case ${i}`, generated(seed, i));
    }
    const verdict = process.env.FIGURE_VERDICT_FILE;
    if (verdict) writeFileSync(verdict, `${head} ${changed} of ${count} cases changed.\n`);
    if (changed) {
      console.error(`${changed} of ${count} cases changed across ${groups.size} groups.`);
      for (const [group, total] of groups) console.error(`${total} × ${group}`);
      if (groups.size > MAX_EXAMPLES)
        console.error(`Examples limited to the first ${MAX_EXAMPLES} groups.`);
      process.exitCode = 1;
      return;
    }
    console.log(`Matched ${count} cases (${end - start} generated).`);
  } finally {
    rmSync(first, { recursive: true, force: true });
    rmSync(second, { recursive: true, force: true });
  }
}

try {
  await main();
} catch (error) {
  console.error("Cannot compare figures.", error);
  process.exitCode = 2;
}
