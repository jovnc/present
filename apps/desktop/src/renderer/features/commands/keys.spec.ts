import { afterEach, describe, expect, it, vi } from "vitest";

const HELD = { metaKey: false, ctrlKey: false, altKey: false, shiftKey: false };

async function keysOn(userAgent: string) {
  vi.resetModules();
  vi.stubGlobal("navigator", { userAgent });
  return import("./keys");
}

afterEach(() => vi.unstubAllGlobals());

describe("on a Mac", () => {
  it.each([
    ["Mod+G", { key: "g", code: "KeyG", metaKey: true }],
    ["Mod+Shift+G", { key: "g", code: "KeyG", metaKey: true, shiftKey: true }],
    ["Ctrl+G", { key: "g", code: "KeyG", ctrlKey: true }],
    ["T", { key: "T", code: "KeyT" }],
    ["Alt+A", { key: "å", code: "KeyA", altKey: true }],
    ["Alt+E", { key: "Dead", code: "KeyE", altKey: true }],
    ["Alt+Shift+H", { key: "Ó", code: "KeyH", altKey: true, shiftKey: true }],
    ["Alt+Space", { key: "\u00a0", code: "Space", altKey: true }],
    ["?", { key: "?", code: "Slash", shiftKey: true }],
    ["?", { key: "?", code: "KeyM", shiftKey: true }],
    ["Mod+Shift+/", { key: "?", code: "Slash", metaKey: true, shiftKey: true }],
    ["Mod+Shift+.", { key: ">", code: "Period", metaKey: true, shiftKey: true }],
    ["Shift+1", { key: "!", code: "Digit1", shiftKey: true }],
    ["Space", { key: " ", code: "Space" }],
    ["Mod++", { key: "+", code: "NumpadAdd", metaKey: true }],
    ["A", { key: "a", code: "KeyQ" }],
    ["B", { key: "и", code: "KeyB" }],
    [null, { key: "Shift", code: "ShiftLeft", shiftKey: true }],
  ])("reads %s", async (keys, press) => {
    const { keysOf } = await keysOn("Macintosh");
    expect(keysOf({ ...HELD, ...press })).toBe(keys);
  });

  it("shows keys as a Mac's menus do", async () => {
    const { showKeys } = await keysOn("Macintosh");
    const keys = ["Mod+Shift+G", "Alt+Shift+H", "Backspace", "Mod+\\", "Mod++", "Space"];
    expect(keys.map(showKeys)).toEqual(["⇧⌘G", "⌥⇧H", "⌫", "⌘\\", "⌘+", "Space"]);
  });
});

describe("elsewhere", () => {
  it("takes Ctrl for the main key and spells it out", async () => {
    const { keysOf, showKeys } = await keysOn("Windows NT 10.0");
    const press = { ...HELD, key: "G", code: "KeyG", ctrlKey: true, shiftKey: true };
    expect(keysOf(press)).toBe("Mod+Shift+G");
    expect(showKeys("Mod+Shift+G")).toBe("Ctrl+Shift+G");
  });
});
