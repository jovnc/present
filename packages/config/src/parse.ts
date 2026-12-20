import {
  CameraEntrance,
  CameraKeyword,
  type CameraMove,
  type CameraShot,
  type Presentation,
  SLIDE,
  type Step,
} from "@present/core";
import { type Document, isMap, isNode, isScalar, LineCounter, parseDocument, visit } from "yaml";
import { type core, z } from "zod";

const NAME = /^[\w-]+$/;
const KEYWORDS = new Map<string, CameraKeyword>(
  Object.values(CameraKeyword).map((keyword) => [keyword, keyword]),
);
const RESERVED_NAMES = new Set([...KEYWORDS.keys(), "back"]);

const cameraObjectSchema = z
  .strictObject({
    name: z
      .string()
      .regex(NAME)
      .refine((name) => !RESERVED_NAMES.has(name))
      .optional()
      .describe("Names this box or fit, so a later step on this page can go back to it."),
    to: z
      .string()
      .regex(NAME)
      .optional()
      .describe("top, bottom, out, or a name given earlier on this page."),
    box: z
      .tuple([z.number(), z.number(), z.number().positive()])
      .optional()
      .describe(
        "[left, top, size]: exactly what the audience sees, 16:9. Left and size are % of a screen's width, top is % of its height.",
      ),
    fit: z
      .tuple([z.number(), z.number(), z.number().positive(), z.number().positive()])
      .optional()
      .describe(
        "[left, top, width, height]: a region shown whole, widened to 16:9 and kept inside the page. Left and width are % of a screen's width, top and height % of its height.",
      ),
    entrance: z
      .enum(CameraEntrance)
      .optional()
      .describe("How the camera gets there: glide (the default), fade or appear."),
  })
  .superRefine((camera, context) => {
    const targets = [camera.to, camera.box, camera.fit].filter((target) => target !== undefined);
    if (targets.length !== 1) {
      context.addIssue({ code: "custom", params: { code: ConfigIssueCode.CameraNotValid } });
    } else if (camera.name !== undefined && camera.to !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["name"],
        params: { code: ConfigIssueCode.NameWithoutArea },
      });
    }
  });
const cameraSchema = z.union([
  z
    .string()
    .regex(NAME)
    .transform((to): z.infer<typeof cameraObjectSchema> => ({ to })),
  cameraObjectSchema,
]);
const stepSchema = z.strictObject({
  page: z
    .string()
    .min(1)
    .optional()
    .describe("An https:// URL, or a file next to the presentation, shown from this step."),
  camera: cameraSchema
    .optional()
    .describe("Where the camera goes: top, bottom, out, a name, or {box | fit | to, ...}."),
});
export const configSchema = z.strictObject({
  steps: z.array(stepSchema).optional().describe("Each step is one click."),
});

const CONFIG_KEYS = Object.keys(configSchema.shape);
const STEP_KEYS = Object.keys(stepSchema.shape);
const CAMERA_KEYS = Object.keys(cameraObjectSchema.shape);

export enum ConfigIssueCode {
  YamlSyntax = "yamlSyntax",
  ConfigNotMapping = "configNotMapping",
  UnknownConfigKey = "unknownConfigKey",
  StepsNotList = "stepsNotList",
  StepNotMapping = "stepNotMapping",
  UnknownStepKey = "unknownStepKey",
  PageNotText = "pageNotText",
  CameraNotValid = "cameraNotValid",
  UnknownCameraKey = "unknownCameraKey",
  CameraNameNotValid = "cameraNameNotValid",
  NameWithoutArea = "nameWithoutArea",
  BoxNotValid = "boxNotValid",
  FitNotValid = "fitNotValid",
  CameraEntranceNotValid = "cameraEntranceNotValid",
  UnknownCameraName = "unknownCameraName",
}

type CameraIssueCode =
  | ConfigIssueCode.CameraNotValid
  | ConfigIssueCode.CameraNameNotValid
  | ConfigIssueCode.NameWithoutArea
  | ConfigIssueCode.BoxNotValid
  | ConfigIssueCode.FitNotValid
  | ConfigIssueCode.CameraEntranceNotValid;

export type ConfigIssue = { line: number | null } & (
  | { code: ConfigIssueCode.YamlSyntax }
  | { code: ConfigIssueCode.ConfigNotMapping }
  | { code: ConfigIssueCode.UnknownConfigKey; key: string; allowed: string[] }
  | { code: ConfigIssueCode.StepsNotList }
  | { code: ConfigIssueCode.StepNotMapping; step: number }
  | { code: ConfigIssueCode.UnknownStepKey; step: number; key: string; allowed: string[] }
  | { code: ConfigIssueCode.PageNotText; step: number }
  | { code: CameraIssueCode; step: number }
  | { code: ConfigIssueCode.UnknownCameraKey; step: number; key: string; allowed: string[] }
  | { code: ConfigIssueCode.UnknownCameraName; step: number; name: string }
);

export type ParsedConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: ConfigIssue[] };

type Path = (string | number)[];
type StepData = z.infer<typeof stepSchema>;
type CameraData = z.infer<typeof cameraSchema>;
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

  const lineAt: LineAt = (path, key) => findLine(doc, lines, path, key);
  const result = configSchema.safeParse(data ?? {});
  if (!result.success) {
    return {
      ok: false,
      issues: result.error.issues
        .flatMap(unwrapUnions)
        .flatMap((issue) => toConfigIssues(issue, lineAt)),
    };
  }
  return toPresentation(result.data.steps ?? [], lineAt);
}

function toPresentation(data: StepData[], lineAt: LineAt): ParsedConfig {
  const issues: ConfigIssue[] = [];
  const names = new Map<string, CameraShot>();
  let page: string | null = null;
  const steps = data.map((step, index): Step => {
    if (step.page !== undefined && step.page !== page) {
      page = step.page;
      names.clear();
    }
    const camera = step.camera ? toCameraMove(step.camera, names) : null;
    if (step.camera && !camera) {
      issues.push({
        code: ConfigIssueCode.UnknownCameraName,
        step: index + 1,
        name: step.camera.to ?? "",
        line: lineAt(["steps", index, "camera", "to"]),
      });
    }
    return { page: step.page === undefined ? null : { to: step.page, entrance: SLIDE }, camera };
  });
  return issues.length > 0 ? { ok: false, issues } : { ok: true, presentation: { steps } };
}

function toCameraMove(camera: CameraData, names: Map<string, CameraShot>): CameraMove | null {
  const shot = cameraShot(camera, names);
  if (!shot) return null;
  if (camera.name !== undefined) names.set(camera.name, shot);
  return { shot, entrance: camera.entrance ?? CameraEntrance.Glide };
}

function cameraShot(
  { to = "", box, fit }: CameraData,
  names: Map<string, CameraShot>,
): CameraShot | null {
  if (box) {
    const [left, top, size] = box;
    return { box: { left, top, size } };
  }
  if (fit) {
    const [left, top, width, height] = fit;
    return { fit: { left, top, width, height } };
  }
  const keyword = KEYWORDS.get(to);
  return keyword ? { keyword } : (names.get(to) ?? null);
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

function unwrapUnions(issue: core.$ZodIssue): core.$ZodIssue[] {
  if (issue.code !== "invalid_union") return [issue];
  const matching = issue.errors.find(
    (errors) => !errors.every((inner) => inner.code === "invalid_type" && inner.path.length === 0),
  );
  if (!matching) return [issue];
  return matching.flatMap((inner) =>
    unwrapUnions({ ...inner, path: [...issue.path, ...inner.path] }),
  );
}

const REFINED_CODES: CameraIssueCode[] = [
  ConfigIssueCode.CameraNotValid,
  ConfigIssueCode.NameWithoutArea,
];

const CAMERA_PART_CODES: Record<string, CameraIssueCode> = {
  name: ConfigIssueCode.CameraNameNotValid,
  box: ConfigIssueCode.BoxNotValid,
  fit: ConfigIssueCode.FitNotValid,
  entrance: ConfigIssueCode.CameraEntranceNotValid,
};

function toConfigIssues(issue: core.$ZodIssue, lineAt: LineAt): ConfigIssue[] {
  const path = issue.path.filter((part) => typeof part !== "symbol");
  const [top, index, field, part] = path;
  const step = typeof index === "number" ? index + 1 : null;

  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key): ConfigIssue => {
      const line = lineAt(path, key);
      if (step === null) {
        return { code: ConfigIssueCode.UnknownConfigKey, key, allowed: CONFIG_KEYS, line };
      }
      return field === "camera"
        ? { code: ConfigIssueCode.UnknownCameraKey, step, key, allowed: CAMERA_KEYS, line }
        : { code: ConfigIssueCode.UnknownStepKey, step, key, allowed: STEP_KEYS, line };
    });
  }

  const line = lineAt(path);
  if (top === undefined) return [{ code: ConfigIssueCode.ConfigNotMapping, line }];
  if (step === null) return [{ code: ConfigIssueCode.StepsNotList, line }];
  if (field === undefined) return [{ code: ConfigIssueCode.StepNotMapping, step, line }];
  if (field === "page") return [{ code: ConfigIssueCode.PageNotText, step, line }];
  const refined =
    issue.code === "custom" ? REFINED_CODES.find((code) => code === issue.params?.code) : undefined;
  const code = refined ?? CAMERA_PART_CODES[String(part)] ?? ConfigIssueCode.CameraNotValid;
  return [{ code, step, line }];
}

function findLine(doc: Document, lines: LineCounter, path: Path, key?: string): number | null {
  const node = path.length === 0 ? doc.contents : doc.getIn(path, true);
  if (node === undefined) return findLine(doc, lines, path.slice(0, -1));
  const target =
    key !== undefined && isMap(node)
      ? node.items.find((pair) => isScalar(pair.key) && pair.key.value === key)?.key
      : node;
  return isNode(target) && target.range ? lines.linePos(target.range[0]).line : null;
}
