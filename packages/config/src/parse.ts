import {
  isCameraKeyword,
  type NamedPage,
  type Presentation,
  type Step,
  walkSteps,
} from "@present/core";
import { isMap, isNode, isScalar, isSeq, LineCounter, type Node, parseDocument } from "yaml";

import { stepDescription } from "./description";
import { parseElementKey, SETTING_KEYS, UNSUPPORTED_STEP_KEYS } from "./keys";
import { type ConfigError, keyText, Report, type UnsupportedKey } from "./report";
import { readZoom } from "./zoom";

export type ParsedConfig =
  | { ok: true; presentation: Presentation; unsupported: UnsupportedKey[] }
  | { ok: false; errors: ConfigError[] };

type ReadSteps = { steps: Step[]; nodes: Node[] };

export function parseConfig(text: string): ParsedConfig {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines });
  if (doc.errors.length > 0) {
    return {
      ok: false,
      errors: doc.errors.map((error) => ({
        message: error.message.split("\n")[0] ?? error.message,
        line: error.linePos?.[0].line ?? null,
      })),
    };
  }

  const report = new Report(lines);
  const { presentation, stepNodes } = readPresentation(doc.contents, report);
  if (report.errors.length === 0) {
    for (const problem of walkSteps(presentation.steps).problems) {
      report.error(problem.message, stepNodes[problem.step]);
    }
  }

  return report.errors.length > 0
    ? { ok: false, errors: report.errors }
    : { ok: true, presentation, unsupported: report.unsupported };
}

function readPresentation(
  contents: unknown,
  report: Report,
): { presentation: Presentation; stepNodes: Node[] } {
  const empty = { presentation: { pages: [], steps: [] }, stepNodes: [] };
  if (contents === null) return empty;
  if (!isMap(contents)) {
    report.error('The config must be a mapping of settings, "pages" and "steps".', contents);
    return empty;
  }

  let pagesNode: unknown;
  let stepsNode: unknown;
  for (const pair of contents.items) {
    const key = keyText(pair);
    if (key === "pages") pagesNode = pair.value;
    else if (key === "steps") stepsNode = pair.value;
    else if (SETTING_KEYS.has(key)) report.unsupportedKey(key, pair.key);
    else {
      report.error(
        `The config has an unknown key "${key}"; beside its settings, it has only "pages" and "steps".`,
        pair.key,
      );
    }
  }

  const pages = readPages(pagesNode, report);
  const { steps, nodes } = readSteps(stepsNode, pages, report);
  return { presentation: { pages, steps }, stepNodes: nodes };
}

function readPages(node: unknown, report: Report): NamedPage[] {
  if (node === undefined || (isScalar(node) && node.value === null)) return [];
  if (!isMap(node)) {
    report.error(
      '"pages" must be a mapping of names to pages, as in "pages: {notes: notes.pdf}".',
      node,
    );
    return [];
  }
  return node.items.flatMap((pair) => {
    const name = keyText(pair);
    const location = readLocation(pair.value, `The page "${name}"`, report);
    return location === null ? [] : [{ name, location }];
  });
}

function readSteps(node: unknown, pages: NamedPage[], report: Report): ReadSteps {
  if (node === undefined || (isScalar(node) && node.value === null))
    return { steps: [], nodes: [] };
  if (!isSeq(node)) {
    report.error('"steps" must be a list of steps, as in "steps: [{zoom: top}]".', node);
    return { steps: [], nodes: [] };
  }

  const snapshots = new Set<string>();
  const nodes = node.items.filter(isNode);
  const steps = nodes.map((item, index) =>
    readStep(item, index + 1, index === 0 ? node.commentBefore : undefined, {
      pages,
      snapshots,
      report,
    }),
  );
  checkStepNames(steps, nodes, report);
  return { steps, nodes };
}

type StepContext = { pages: NamedPage[]; snapshots: Set<string>; report: Report };

function readStep(
  item: Node,
  number: number,
  listComment: string | null | undefined,
  { pages, snapshots, report }: StepContext,
): Step {
  const label = `Step ${number}`;
  const step: Step = {
    name: null,
    description: stepDescription(item, listComment),
    notes: "",
    page: null,
    elements: [],
  };

  if (isScalar(item) && item.value === "clear") {
    report.unsupportedKey("clear", item);
    return step;
  }
  if (!isMap(item)) {
    report.error(
      `${label} must be "clear" or a mapping of its elements, as in "- zoom: top".`,
      item,
    );
    return step;
  }

  for (const pair of item.items) {
    const key = keyText(pair);
    if (key === "name") {
      step.name = readText(pair.value, `${label}'s "name"`, report);
    } else if (key === "notes") {
      step.notes = readText(pair.value, `${label}'s "notes"`, report) ?? "";
    } else if (key === "page") {
      const location = readLocation(pair.value, `${label}'s page`, report);
      step.page = pages.find((page) => page.name === location)?.location ?? location;
    } else if (UNSUPPORTED_STEP_KEYS.has(key)) {
      report.unsupportedKey(key, pair.key);
    } else {
      const element = parseElementKey(key);
      if (!element) {
        report.error(`${label} has an unknown key "${key}".`, pair.key);
      } else if (element.kind !== "zoom") {
        report.unsupportedKey(key, pair.key);
        if ((element.kind === "snapshot" || element.kind === "shot") && element.name) {
          snapshots.add(element.name);
        }
      } else if (element.name !== null && isCameraKeyword(element.name)) {
        report.error(
          `${label}'s zoom uses the name "${element.name}", which is a camera keyword; pick another name.`,
          pair.key,
        );
      } else if (step.elements.length > 0) {
        report.error(`${label} has more than one zoom; a step moves the camera once.`, pair.key);
      } else {
        const move = readZoom(pair.value, { label, name: element.name, snapshots, report });
        if (move) step.elements.push(move);
      }
    }
  }
  return step;
}

function readText(node: unknown, label: string, report: Report): string | null {
  if (isScalar(node) && typeof node.value === "string" && node.value !== "") return node.value;
  report.error(`${label} must be text.`, node);
  return null;
}

function readLocation(node: unknown, label: string, report: Report): string | null {
  if (isScalar(node) && typeof node.value === "string" && node.value !== "") return node.value;
  if (isMap(node)) {
    let file: string | null = null;
    for (const pair of node.items) {
      const key = keyText(pair);
      if (key === "file") file = readText(pair.value, `${label}'s "file"`, report);
      else if (key === "theme") report.unsupportedKey(key, pair.key);
      else report.error(`${label} has an unknown key "${key}".`, pair.key);
    }
    return file;
  }
  report.error(
    `${label} must be an https:// URL, a file next to the config or a named page, as in "page: results.html".`,
    node,
  );
  return null;
}

function checkStepNames(steps: Step[], nodes: Node[], report: Report) {
  const firstWithName = new Map<string, number>();
  steps.forEach((step, index) => {
    if (step.name === null) return;
    const first = firstWithName.get(step.name);
    if (first === undefined) firstWithName.set(step.name, index);
    else {
      report.error(
        `Steps ${first + 1} and ${index + 1} are both named "${step.name}"; give each step its own name.`,
        nodes[index],
      );
    }
  });
}
