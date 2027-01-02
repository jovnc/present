import { dirname } from "node:path";

import { runFigure, WEB_PAGE } from "@present/figure";

import { type ResolvedPage, resolvePage } from "../presenting/page-files";

type FigurePages = { path: string | null; pages: readonly string[] };

export function pagesAfter(text: string, lastGood: readonly string[]): readonly string[] {
  if (lastGood.length === 0 && !text.includes(WEB_PAGE)) return lastGood;
  const result = runFigure(text, roughWidth);
  if (!result.ok) return lastGood;
  return result.figure.pageMoves.flatMap(({ entering }) => entering?.page.name ?? []);
}

export function findPageOf(
  { path, pages }: FigurePages,
  page: string,
): Promise<ResolvedPage> | null {
  return pages.includes(page) ? resolvePage(page, path && dirname(path)) : null;
}

export function folderOf({
  path,
  pages,
  pageFolder,
}: FigurePages & { pageFolder: string | null }): string | null {
  if (path !== null) return dirname(path);
  return pages.some((page) => !/^https:/i.test(page)) ? pageFolder : null;
}

export function roughWidth(text: string, size: number): number {
  return (text.length * size) / 2;
}
