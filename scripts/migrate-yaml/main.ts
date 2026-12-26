import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { parseConfig } from "@present/config";
import {
  type Document,
  isAlias,
  isMap,
  isScalar,
  isSeq,
  LineCounter,
  type Pair,
  parseDocument,
  visit,
  YAMLMap,
} from "yaml";

export type Warning = { line: number | null; message: string };
export type Migration = { text: string; warnings: Warning[] };

type Warn = (node: unknown, message: string) => void;

const ZOOM_KEY = /^zoom(?:\s+(\S+))?$/;
const PAGE_ENTRANCE_KEYS = new Set(["entrance", "from"]);

export function migrateYaml(text: string): Migration {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines });
  if (doc.errors.length > 0) throw new Error("The file isn't valid YAML.");

  const warnings: Warning[] = [];
  const warn: Warn = (node, message) => {
    const start = isScalar(node) || isMap(node) || isSeq(node) ? node.range?.[0] : undefined;
    warnings.push({ line: start === undefined ? null : lines.linePos(start).line, message });
  };
  const aliased = new Set<unknown>();
  visit(doc, { Alias: (_, alias) => void aliased.add(alias.resolve(doc)) });
  const isShared = (node: unknown) => isAlias(node) || aliased.has(node);
  const steps = doc.get("steps", true);
  for (const step of isSeq(steps) ? steps.items : []) {
    if (!isMap(step)) continue;
    for (const pair of step.items) migrateZoom(doc, step, pair, { warn, isShared });
    migratePageEntrance(doc, step, warn);
  }
  const output = doc.toString({ lineWidth: 0, flowCollectionPadding: false });
  const parsed = parseConfig(output);
  for (const error of parsed.ok ? [] : parsed.errors) {
    const detail = "key" in error ? ` "${error.key}"` : "name" in error ? ` "${error.name}"` : "";
    warnings.push({
      line: error.line,
      message: `present can't open this yet: ${error.code}${detail}.`,
    });
  }
  warnings.sort((a, b) => (a.line ?? Infinity) - (b.line ?? Infinity));
  return { text: output, warnings };
}

function migrateZoom(
  doc: Document,
  step: YAMLMap,
  pair: Pair,
  { warn, isShared }: { warn: Warn; isShared: (node: unknown) => boolean },
) {
  const { key, value: camera } = pair;
  if (!isScalar(key) || typeof key.value !== "string") return;
  const match = ZOOM_KEY.exec(key.value);
  if (!match) return;
  if (step.has("camera")) {
    warn(key, `The step already has a "camera", so "${key.value}" is left as it is.`);
    return;
  }
  const rect = isMap(camera) ? camera.get("rect", true) : undefined;
  if (isShared(camera) || isShared(rect) || (isSeq(rect) && rect.items.some(isShared))) {
    warn(key, `"${key.value}" shares a YAML anchor with another step, so it's left as it is.`);
    return;
  }
  const name = match[1];
  key.value = "camera";
  if (!isMap(camera)) {
    if (name)
      warn(key, `"zoom ${name}" names something other than a zoom area; its name is dropped.`);
    return;
  }
  for (const item of camera.items) {
    if (keyOf(item) === "rect") migrateRect(item, warn);
  }
  if (name) camera.items.unshift(doc.createPair("name", name));
}

function migratePageEntrance(doc: Document, step: YAMLMap, warn: Warn) {
  const moved = step.items.filter((pair) => PAGE_ENTRANCE_KEYS.has(String(keyOf(pair))));
  const [first] = moved;
  if (!first) return;
  const page = step.items.find((pair) => keyOf(pair) === "page");
  if (!page || !isScalar(page.value)) {
    warn(first.key, `"${String(keyOf(first))}" isn't beside a page, so it's left as it is.`);
    return;
  }
  const map = new YAMLMap();
  map.items = [doc.createPair("to", page.value), ...moved];
  map.flow = moved.length === 1;
  page.value = map;
  step.items = step.items.filter((pair) => !moved.includes(pair));
}

function keyOf(pair: Pair) {
  return isScalar(pair.key) ? pair.key.value : null;
}

function migrateRect(pair: Pair, warn: Warn) {
  const { key, value: rect } = pair;
  if (!isScalar(key) || !isSeq(rect) || rect.items.length !== 4) {
    warn(key, `"rect" isn't [left, top, width, height], so it's left as it is.`);
    return;
  }
  const [, , width, height] = rect.items.map((item) => (isScalar(item) ? item.value : null));
  if (typeof width === "number" && width === height) {
    key.value = "box";
    rect.items.pop();
  } else {
    key.value = "fit";
  }
}

async function main(paths: string[]) {
  if (paths.length === 0) {
    console.error("Usage: pnpm scripts migrate-yaml <presentation.yaml>...");
    process.exitCode = 1;
    return;
  }
  const cwd = process.env.INIT_CWD ?? process.cwd();
  for (const path of paths) {
    const file = resolve(cwd, path);
    try {
      const { text, warnings } = migrateYaml(await readFile(file, "utf8"));
      await writeFile(file, text);
      console.log(`Migrated ${path}`);
      for (const { line, message } of warnings) {
        console.warn(`  ${line === null ? "" : `Line ${line}: `}${message}`);
      }
    } catch (error) {
      console.error(
        `Couldn't migrate ${path}: ${error instanceof Error ? error.message : String(error)}`,
      );
      process.exitCode = 1;
    }
  }
}

if (import.meta.main) await main(process.argv.slice(2));
