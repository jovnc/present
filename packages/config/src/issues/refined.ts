import type { core } from "zod";

import { STEP_ISSUE_CODES, type StepIssueCode } from "./codes";

export function refinedIssue(code: StepIssueCode, path: string[] = []) {
  return { code: "custom" as const, path, params: { code } };
}

export function refinedCode(issue: core.$ZodIssue): StepIssueCode | undefined {
  if (issue.code !== "custom") return undefined;
  return STEP_ISSUE_CODES.find((code) => code === issue.params?.code);
}
