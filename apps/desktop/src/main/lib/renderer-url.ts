import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function rendererUrl(): string {
  return (
    MAIN_WINDOW_VITE_DEV_SERVER_URL ||
    pathToFileURL(join(import.meta.dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`)).href
  );
}

export function isTrustedUrl(url: string, expectedUrl: string = rendererUrl()): boolean {
  if (!URL.canParse(url)) return false;
  const actual = new URL(url);
  const expected = new URL(expectedUrl);
  if (expected.protocol === "file:") {
    return actual.protocol === "file:" && actual.pathname === expected.pathname;
  }
  return actual.origin === expected.origin;
}
