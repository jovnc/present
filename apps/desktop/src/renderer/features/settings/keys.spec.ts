import { afterEach, expect, it, vi } from "vitest";

async function keysOn(userAgent: string) {
  vi.resetModules();
  vi.stubGlobal("navigator", { userAgent });
  return import("./keys");
}

afterEach(() => vi.unstubAllGlobals());

it("shows keys as a Mac's menus do, and spelt out elsewhere", async () => {
  const mac = await keysOn("Macintosh");
  expect(mac.showKeys("Mod+Shift+Z")).toBe("⇧⌘Z");
  const windows = await keysOn("Windows NT 10.0");
  expect(windows.showKeys("Mod+Shift+Z")).toBe("Ctrl+Shift+Z");
});
