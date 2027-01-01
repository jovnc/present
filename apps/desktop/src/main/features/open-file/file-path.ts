import { extname, resolve } from "node:path";

export const FIGURE_EXTENSION = "figure";

export function isFigurePath(path: string): boolean {
  return extname(path).toLowerCase() === `.${FIGURE_EXTENSION}`;
}

export function filePathFromArgs(args: string[]): string | null {
  const path = args.slice(1).find(isFigurePath);
  return path ? resolve(path) : null;
}
