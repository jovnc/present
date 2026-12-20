import type { Presentation } from "@present/core";
import { type Document, isMap, isNode, isScalar, LineCounter, parseDocument, visit } from "yaml";
import { type core, z } from "zod";

const stepSchema = z.strictObject({ page: z.string().min(1).optional() });
const configSchema = z.strictObject({ steps: z.array(stepSchema).optional() });

const CONFIG_KEYS = Object.keys(configSchema.shape);
const STEP_KEYS = Object.keys(stepSchema.shape);

export enum ConfigIssueCode {
  YamlSyntax = "yamlSyntax",
  ConfigNotMapping = "configNotMapping",
  UnknownConfigKey = "unknownConfigKey",
  StepsNotList = "stepsNotList",
  StepNotMapping = "stepNotMapping",
  UnknownStepKey = "unknownStepKey",
  PageNotText = "pageNotText",
}

export type ConfigIssue = { line: number | null } & (
  | { code: ConfigIssueCode.YamlSyntax }
  | { code: ConfigIssueCode.ConfigNotMapping }
  | { code: ConfigIssueCode.UnknownConfigKey; key: string; allowed: string[] }
  | { code: ConfigIssueCode.StepsNotList }
  | { code: ConfigIssueCode.StepNotMapping; step: number }
  | { code: ConfigIssueCode.UnknownStepKey; step: number; key: string; allowed: string[] }
  | { code: ConfigIssueCode.PageNotText; step: number }
);

export type ParsedConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: ConfigIssue[] };

type Path = (string | number)[];
type LineAt = (path: Path, key?: string) => number | null;

export function parseConfig(text: string): ParsedConfig {
  const lines = new LineCounter();
  const doc = parseDocument(text, { lineCounter: lines });
  const syntaxLines = [
    ...doc.errors.map((error) => error.linePos?.[0].line ?? null),
    ...unresolvedAliasLines(doc, lines),
  ];
  if (syntaxLines.length > 0) return yamlSyntax(syntaxLines);

  let data: unknown;
  try {
    data = doc.toJS();
  } catch {
    return yamlSyntax([null]);
  }

  const result = configSchema.safeParse(data ?? {});
  if (!result.success) {
    const lineAt: LineAt = (path, key) => findLine(doc, lines, path, key);
    return {
      ok: false,
      issues: result.error.issues.flatMap((issue) => toConfigIssues(issue, lineAt)),
    };
  }

  const steps = (result.data.steps ?? []).map((step) => ({
    page: step.page ?? null,
    camera: null,
  }));
  return { ok: true, presentation: { steps } };
}

function yamlSyntax(lines: (number | null)[]): ParsedConfig {
  return { ok: false, issues: lines.map((line) => ({ code: ConfigIssueCode.YamlSyntax, line })) };
}

function unresolvedAliasLines(doc: Document, lines: LineCounter): (number | null)[] {
  const anchors = new Set<string>();
  const found: (number | null)[] = [];
  visit(doc, {
    Node(_, node) {
      if (node.anchor) anchors.add(node.anchor);
    },
    Alias(_, alias) {
      if (!anchors.has(alias.source)) {
        found.push(alias.range ? lines.linePos(alias.range[0]).line : null);
      }
    },
  });
  return found;
}

function toConfigIssues(issue: core.$ZodIssue, lineAt: LineAt): ConfigIssue[] {
  const path = issue.path.filter((part) => typeof part !== "symbol");
  const [top, index, field] = path;
  const step = typeof index === "number" ? index + 1 : null;

  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key) =>
      step === null
        ? {
            code: ConfigIssueCode.UnknownConfigKey,
            key,
            allowed: CONFIG_KEYS,
            line: lineAt(path, key),
          }
        : {
            code: ConfigIssueCode.UnknownStepKey,
            step,
            key,
            allowed: STEP_KEYS,
            line: lineAt(path, key),
          },
    );
  }

  const line = lineAt(path);
  if (top === undefined) return [{ code: ConfigIssueCode.ConfigNotMapping, line }];
  if (step === null) return [{ code: ConfigIssueCode.StepsNotList, line }];
  if (field === undefined) return [{ code: ConfigIssueCode.StepNotMapping, step, line }];
  return [{ code: ConfigIssueCode.PageNotText, step, line }];
}

function findLine(doc: Document, lines: LineCounter, path: Path, key?: string): number | null {
  const node = path.length === 0 ? doc.contents : doc.getIn(path, true);
  const target =
    key !== undefined && isMap(node)
      ? node.items.find((pair) => isScalar(pair.key) && pair.key.value === key)?.key
      : node;
  return isNode(target) && target.range ? lines.linePos(target.range[0]).line : null;
}
