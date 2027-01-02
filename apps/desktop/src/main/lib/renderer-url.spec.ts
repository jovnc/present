import { expect, it } from "vitest";

import { isTrustedUrl } from "./renderer-url";

const DEV = "http://localhost:5173";
const BUNDLED = "file:///app/.vite/renderer/main_window/index.html";

it.each([
  ["trusts the dev server", `${DEV}/#/settings`, DEV, true],
  ["refuses another port", "http://localhost:5174/", DEV, false],
  ["refuses another site", "https://example.com/", DEV, false],
  ["trusts the bundled page with a route", `${BUNDLED}#/settings`, BUNDLED, true],
  ["refuses another local file", "file:///tmp/evil.html", BUNDLED, false],
  ["refuses what is not a URL", "", BUNDLED, false],
])("%s", (_, url, expected, isTrusted) => {
  expect(isTrustedUrl(url, expected)).toBe(isTrusted);
});
