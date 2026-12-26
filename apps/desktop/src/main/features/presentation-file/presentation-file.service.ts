import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { type ConfigError, parseConfig } from "@present/config";
import type { Presentation, Step } from "@present/core";

export enum FileIssueCode {
  FileUnreadable = "fileUnreadable",
  PageMissing = "pageMissing",
  PageNotFile = "pageNotFile",
  PageOutsideFolder = "pageOutsideFolder",
  PageNotUrl = "pageNotUrl",
}

type PageIssueCode =
  | FileIssueCode.PageMissing
  | FileIssueCode.PageNotFile
  | FileIssueCode.PageOutsideFolder
  | FileIssueCode.PageNotUrl;

export type FileIssue =
  | ConfigError
  | { code: FileIssueCode.FileUnreadable; line: null }
  | { code: PageIssueCode; step: number; page: string; line: null };

export type ReadPresentation =
  | { ok: true; presentation: Presentation }
  | { ok: false; issues: FileIssue[] };

export async function readPresentation(path: string): Promise<ReadPresentation> {
  const text = await readFile(path, "utf8").catch(() => null);
  if (text === null)
    return { ok: false, issues: [{ code: FileIssueCode.FileUnreadable, line: null }] };

  const parsed = parseConfig(text);
  if (!parsed.ok) return { ok: false, issues: parsed.errors };

  const folder = await realpath(dirname(path));
  const steps: Step[] = [];
  const issues: FileIssue[] = [];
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
    return url ? { url: url.href } : { issue: FileIssueCode.PageNotUrl };
  }
  const requested = resolve(folder, page);
  const file = await realpath(requested).catch(() => null);
  if (file === null) return { issue: FileIssueCode.PageMissing };
  // Pages must stay inside the presentation's folder so a shared deck can't show other files on this computer.
  const fromFolder = relative(folder, file);
  if (fromFolder === ".." || fromFolder.startsWith(`..${sep}`) || isAbsolute(fromFolder)) {
    return { issue: FileIssueCode.PageOutsideFolder };
  }
  if (!(await stat(file)).isFile()) return { issue: FileIssueCode.PageNotFile };
  return { url: pathToFileURL(requested).href };
}
