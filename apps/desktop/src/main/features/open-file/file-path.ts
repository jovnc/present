import { extname, resolve } from "node:path";

export const OPENABLE_EXTENSIONS = ["yaml", "yml", "figure"];

export function isFigurePath(path: string): boolean {
  return extname(path).toLowerCase() === ".figure";
}

export function filePathFromArgs(args: string[]): string | null {
  const path = args
    .slice(1)
    .find((arg) => OPENABLE_EXTENSIONS.includes(extname(arg).slice(1).toLowerCase()));
  return path ? resolve(path) : null;
}
