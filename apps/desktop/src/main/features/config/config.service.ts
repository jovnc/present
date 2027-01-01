import { readFile } from "node:fs/promises";
import { dirname } from "node:path";

import { type ConfigError, parseConfig } from "@present/config";
import type { Presentation, Step } from "@present/core";
import { locale, t } from "@shared/i18n/messages";

import { type FilePageIssue, resolvePage } from "../presenting/page-files";

const allowedKeys = new Intl.ListFormat(locale, { type: "disjunction" });

export enum ConfigIssueCode {
  FileUnreadable = "fileUnreadable",
}

export type ConfigIssue =
  | ConfigError
  | { code: ConfigIssueCode.FileUnreadable; line: null }
  | { code: FilePageIssue; step: number; page: string; line: null };

export type ReadConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: ConfigIssue[] };

export async function readConfig(path: string): Promise<ReadConfig> {
  const text = await readFile(path, "utf8").catch(() => null);
  if (text === null)
    return { ok: false, issues: [{ code: ConfigIssueCode.FileUnreadable, line: null }] };

  const parsed = parseConfig(text);
  if (!parsed.ok) return { ok: false, issues: parsed.errors };

  const folder = dirname(path);
  const steps: Step[] = [];
  const issues: ConfigIssue[] = [];
  for (const [index, step] of parsed.presentation.steps.entries()) {
    if (step.page === null) {
      steps.push(step);
      continue;
    }
    const resolved = await resolvePage(step.page.to, folder);
    if ("issue" in resolved) {
      issues.push({ code: resolved.issue, step: index + 1, page: step.page.to, line: null });
    } else {
      steps.push({ ...step, page: { ...step.page, to: resolved.url } });
    }
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, presentation: { ...parsed.presentation, steps } };
}

export function describeIssue(issue: ConfigIssue): string {
  const { code, line, ...params } = issue;
  const message = t(
    `Config.errors.${code}`,
    "allowed" in params
      ? { ...params, allowed: allowedKeys.format(params.allowed.map((key) => `"${key}"`)) }
      : params,
  );
  return line === null ? message : t("Config.errors.line", { line, message });
}
