import { realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import { PageIssueCode } from "@shared/features/presenting/constants";

export type FilePageIssue = Exclude<PageIssueCode, PageIssueCode.FigureNotSaved>;
export type ResolvedPage<Issue = PageIssueCode> = { url: string } | { issue: Issue };

export function resolvePage(page: string, folder: string): Promise<ResolvedPage<FilePageIssue>>;
export function resolvePage(page: string, folder: string | null): Promise<ResolvedPage>;
export async function resolvePage(page: string, folder: string | null): Promise<ResolvedPage> {
  if (/^https:/i.test(page)) {
    const url = URL.parse(page);
    return url ? { url: url.href } : { issue: PageIssueCode.PageNotUrl };
  }
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(page)) return { issue: PageIssueCode.PageNotUrl };
  if (folder === null) return { issue: PageIssueCode.FigureNotSaved };
  const requested = resolve(folder, page);
  const [home, file] = await Promise.all([
    realpath(folder).catch(() => null),
    realpath(requested).catch(() => null),
  ]);
  if (home === null || file === null) return { issue: PageIssueCode.PageMissing };
  // Pages must stay inside the presentation's folder so a shared deck can't show other files on this computer.
  const fromFolder = relative(home, file);
  if (fromFolder === ".." || fromFolder.startsWith(`..${sep}`) || isAbsolute(fromFolder)) {
    return { issue: PageIssueCode.PageOutsideFolder };
  }
  if (!(await stat(file)).isFile()) return { issue: PageIssueCode.PageNotFile };
  return { url: pathToFileURL(requested).href };
}
