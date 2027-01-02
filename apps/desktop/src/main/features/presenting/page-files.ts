import { randomUUID } from "node:crypto";
import { realpath, stat } from "node:fs/promises";
import { basename, isAbsolute, relative, resolve, sep } from "node:path";

import type { NamedPage } from "@shared/features/authoring/ipc";
import { PageIssueCode } from "@shared/features/presenting/constants";

export const PAGE_SCHEME = "figure-page";

export type ResolvedPage = { url: string } | { issue: PageIssueCode };

type Found =
  | { home: string; file: string; asked: string; mtimeMs: number }
  | { issue: PageIssueCode };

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
  const path = found.asked.split(sep).map(encodeURIComponent).join("/");
  return { url: `${PAGE_SCHEME}://${hostOf(found.home)}/${path}` };
}

export async function pageNameOf(path: string, folder: string): Promise<NamedPage> {
  const found = await findInside(folder, path);
  // The dialog can answer with the real path when the folder was opened through a link.
  const same =
    "issue" in found ? await findInside(await realOf(folder), await realOf(path)) : found;
  if ("issue" in same) return { page: basename(path), issue: same.issue };
  return { page: same.asked.split(sep).join("/"), issue: null };
}

function realOf(path: string): Promise<string> {
  return realpath(path).catch(() => path);
}

export async function fileAt(url: string): Promise<string | null> {
  const { host, pathname } = new URL(url);
  const folder = foldersByHost.get(host);
  if (folder === undefined) return null;
  const found = await findInside(folder, `.${decodeURIComponent(pathname)}`);
  return "issue" in found ? null : found.file;
}

// Pages must stay inside the figure's folder so a shared figure can't read other files on this computer.
export async function findInside(folder: string, path: string): Promise<Found> {
  const requested = resolve(folder, path);
  const [home, file] = await Promise.all([
    realpath(folder).catch(() => null),
    realpath(requested).catch(() => null),
  ]);
  if (home === null || file === null) return { issue: PageIssueCode.PageMissing };
  const asked = relative(folder, requested);
  if (leavesFolder(asked) || leavesFolder(relative(home, file))) {
    return { issue: PageIssueCode.PageOutsideFolder };
  }
  const info = await stat(file);
  if (!info.isFile()) return { issue: PageIssueCode.PageNotFile };
  return { home, file, asked, mtimeMs: info.mtimeMs };
}

export function leavesFolder(path: string): boolean {
  return path === ".." || path.startsWith(`..${sep}`) || isAbsolute(path);
}

// A random host keeps one figure's pages from reaching another figure's folder.
function hostOf(folder: string): string {
  const known = [...foldersByHost].find(([, each]) => each === folder);
  if (known) return known[0];
  const host = randomUUID();
  foldersByHost.set(host, folder);
  return host;
}
