import type { core, z } from "zod";

import { cameraCodes } from "../fields/camera";
import { pageCodes } from "../fields/page";
import type { configSchema, stepSchema } from "../schema";
import type { LineAt, Path } from "../yaml";
import {
  type ConfigIssue,
  ConfigIssueCode,
  type StepFieldCodes,
  type StepIssueCode,
} from "./codes";
import { refinedCode } from "./refined";

type OptionIssueCode = ConfigIssueCode.StepsNotList;

const OPTION_CODES: Record<string, OptionIssueCode> = {
  steps: ConfigIssueCode.StepsNotList,
} satisfies Record<keyof z.infer<typeof configSchema>, OptionIssueCode>;

const STEP_FIELD_CODES: Record<string, StepFieldCodes> = {
  page: pageCodes,
  camera: cameraCodes,
} satisfies Record<keyof z.infer<typeof stepSchema>, StepFieldCodes>;

export function toConfigIssues(issues: core.$ZodIssue[], lineAt: LineAt): ConfigIssue[] {
  return issues.flatMap(unwrapUnions).flatMap((issue) => toConfigIssue(issue, lineAt));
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

function toConfigIssue(issue: core.$ZodIssue, lineAt: LineAt): ConfigIssue[] {
  const path = issue.path.filter((part) => typeof part !== "symbol");
  return issue.code === "unrecognized_keys"
    ? issue.keys.map((key) => unknownKey(key, path, lineAt(path, key)))
    : [wrongValue(refinedCode(issue), path, lineAt(path))];
}

function unknownKey(key: string, [, index, field = ""]: Path, line: number | null): ConfigIssue {
  if (typeof index !== "number") {
    const allowed = Object.keys(OPTION_CODES);
    return { code: ConfigIssueCode.UnknownConfigKey, key, allowed, line };
  }
  const codes = STEP_FIELD_CODES[field];
  const code = codes?.unknownKey ?? ConfigIssueCode.UnknownStepKey;
  const allowed = Object.keys(codes?.parts ?? STEP_FIELD_CODES);
  return { code, step: index + 1, key, allowed, line };
}

function wrongValue(
  refined: StepIssueCode | undefined,
  [option = "", index, field = "", part = ""]: Path,
  line: number | null,
): ConfigIssue {
  if (option !== "steps" || typeof index !== "number") {
    return { code: OPTION_CODES[option] ?? ConfigIssueCode.ConfigNotMapping, line };
  }
  const step = index + 1;
  const codes = STEP_FIELD_CODES[field];
  if (!codes) return { code: ConfigIssueCode.StepNotMapping, step, line };
  return { code: refined ?? codes.parts[part] ?? codes.notValid, step, line };
}
