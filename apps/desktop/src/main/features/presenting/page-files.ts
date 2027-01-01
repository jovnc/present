import { randomUUID } from "node:crypto";
import { realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";

import { PageIssueCode } from "@shared/features/presenting/constants";

export const PAGE_SCHEME = "figure-page";

export type ResolvedPage = { url: string } | { issue: PageIssueCode };

type Found = { home: string; file: string; fromFolder: string } | { issue: PageIssueCode };

const foldersByHost = new Map<string, string>();

export async function resolvePage(page: string, folder: string | null): Promise<ResolvedPage> {
  if (/^https:/i.test(page)) {
    const url = URL.parse(page);
    return url ? { url: url.href } : { issue: PageIssueCode.PageNotUrl };
  }
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(page)) return { issue: PageIssueCode.PageNotUrl };
  if (folder === null) return { issue: PageIssueCode.FigureNotSaved };
  const found = await findInside(folder, page);
  if ("issue" in found) return found;
  const path = found.fromFolder.split(sep).map(encodeURIComponent).join("/");
  return { url: `${PAGE_SCHEME}://${hostOf(found.home)}/${path}` };
}

export async function fileAt(url: string): Promise<string | null> {
  const { host, pathname } = new URL(url);
  const folder = foldersByHost.get(host);
  if (folder === undefined) return null;
  const found = await findInside(folder, `.${decodeURIComponent(pathname)}`);
  return "issue" in found ? null : found.file;
}

// Pages must stay inside the figure's folder so a shared figure can't read other files on this computer.
async function findInside(folder: string, path: string): Promise<Found> {
  const [home, file] = await Promise.all([
    realpath(folder).catch(() => null),
    realpath(resolve(folder, path)).catch(() => null),
  ]);
  if (home === null || file === null) return { issue: PageIssueCode.PageMissing };
  const fromFolder = relative(home, file);
  if (fromFolder === ".." || fromFolder.startsWith(`..${sep}`) || isAbsolute(fromFolder)) {
    return { issue: PageIssueCode.PageOutsideFolder };
  }
  if (!(await stat(file)).isFile()) return { issue: PageIssueCode.PageNotFile };
  return { home, file, fromFolder };
}

// A random host keeps one figure's pages from reaching another figure's folder.
function hostOf(folder: string): string {
  const known = [...foldersByHost].find(([, each]) => each === folder);
  if (known) return known[0];
  const host = randomUUID();
  foldersByHost.set(host, folder);
  return host;
}
