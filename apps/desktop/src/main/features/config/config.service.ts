import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { type ConfigError, parseConfig } from "@present/config";
import type { Presentation, Step } from "@present/core";
import { locale, t } from "@shared/i18n/messages";

const allowedKeys = new Intl.ListFormat(locale, { type: "disjunction" });

export enum ConfigIssueCode {
  FileUnreadable = "fileUnreadable",
  PageMissing = "pageMissing",
  PageNotFile = "pageNotFile",
  PageOutsideFolder = "pageOutsideFolder",
  PageNotUrl = "pageNotUrl",
}

type PageIssueCode =
  | ConfigIssueCode.PageMissing
  | ConfigIssueCode.PageNotFile
  | ConfigIssueCode.PageOutsideFolder
  | ConfigIssueCode.PageNotUrl;

export type ConfigIssue =
  | ConfigError
  | { code: ConfigIssueCode.FileUnreadable; line: null }
  | { code: PageIssueCode; step: number; page: string; line: null };

export type ReadConfig =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: ConfigIssue[] };

export async function readConfig(path: string): Promise<ReadConfig> {
  const text = await readFile(path, "utf8").catch(() => null);
  if (text === null)
    return { ok: false, issues: [{ code: ConfigIssueCode.FileUnreadable, line: null }] };

  const parsed = parseConfig(text);
  if (!parsed.ok) return { ok: false, issues: parsed.errors };

  const folder = await realpath(dirname(path));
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

async function resolvePage(
  page: string,
  folder: string,
): Promise<{ url: string } | { issue: PageIssueCode }> {
  if (/^https:/i.test(page)) {
    const url = URL.parse(page);
    return url ? { url: url.href } : { issue: ConfigIssueCode.PageNotUrl };
  }
  const requested = resolve(folder, page);
  const file = await realpath(requested).catch(() => null);
  if (file === null) return { issue: ConfigIssueCode.PageMissing };
  // Pages must stay inside the presentation's folder so a shared deck can't show other files on this computer.
  const fromFolder = relative(folder, file);
  if (fromFolder === ".." || fromFolder.startsWith(`..${sep}`) || isAbsolute(fromFolder)) {
    return { issue: ConfigIssueCode.PageOutsideFolder };
  }
  if (!(await stat(file)).isFile()) return { issue: ConfigIssueCode.PageNotFile };
  return { url: pathToFileURL(requested).href };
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
