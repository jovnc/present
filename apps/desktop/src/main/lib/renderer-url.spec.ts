import { describe, expect, it } from "vitest";

import { isTrustedUrl } from "./renderer-url";

describe("isTrustedUrl", () => {
  const devUrl = "http://localhost:5173";
  const fileUrl = "file:///app/.vite/renderer/main_window/index.html";

  it("accepts the dev server origin", () => {
    expect(isTrustedUrl("http://localhost:5173/#/settings", devUrl)).toBe(true);
  });

  it("rejects other origins", () => {
    expect(isTrustedUrl("http://localhost:5174/", devUrl)).toBe(false);
    expect(isTrustedUrl("https://example.com/", devUrl)).toBe(false);
  });

  it("accepts the bundled index.html with a route hash", () => {
    expect(
      isTrustedUrl("file:///app/.vite/renderer/main_window/index.html#/settings", fileUrl),
    ).toBe(true);
  });

  it("rejects other local files", () => {
    expect(isTrustedUrl("file:///tmp/evil.html", fileUrl)).toBe(false);
  });

  it("rejects unparseable urls", () => {
    expect(isTrustedUrl("", fileUrl)).toBe(false);
  });
});
