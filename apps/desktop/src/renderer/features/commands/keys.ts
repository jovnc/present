export const isMac = navigator.userAgent.includes("Mac");

type Press = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;

const MODIFIERS = ["Meta", "Control", "Alt", "Shift", "AltGraph", "CapsLock", "Fn"];
const HELD = isMac ? ["Ctrl", "Alt", "Shift", "Mod"] : ["Mod", "Alt", "Shift"];

const PRINTED: Record<string, string> = {
  Space: "Space",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  Comma: ",",
  Period: ".",
  Slash: "/",
};

const ARROWS = { ArrowLeft: "←", ArrowUp: "↑", ArrowRight: "→", ArrowDown: "↓" };
const CAPS: Record<string, string> = isMac
  ? {
      ...ARROWS,
      Mod: "⌘",
      Ctrl: "⌃",
      Alt: "⌥",
      Shift: "⇧",
      Backspace: "⌫",
      Delete: "⌦",
      Enter: "↩",
      Escape: "Esc",
    }
  : { ...ARROWS, Mod: "Ctrl", Delete: "Del", Escape: "Esc" };

export function keysOf(press: Press): string | null {
  const key = keyOf(press);
  if (key === null) return null;
  const { metaKey, ctrlKey, altKey, shiftKey } = press;
  if (press.key === "?" && !metaKey && !ctrlKey && !altKey) return "?";
  return [
    ...((isMac ? metaKey : ctrlKey) ? ["Mod"] : []),
    ...(isMac && ctrlKey ? ["Ctrl"] : []),
    ...(altKey ? ["Alt"] : []),
    ...(shiftKey ? ["Shift"] : []),
    key,
  ].join("+");
}

export function capsOf(keys: string): string[] {
  const parts = partsOf(keys);
  return [...HELD.filter((held) => parts.includes(held)), ...parts.slice(-1)].map(
    (part) => CAPS[part] ?? part,
  );
}

export function showKeys(keys: string): string {
  return capsOf(keys).join(isMac ? "" : "+");
}

export function partsOf(keys: string): string[] {
  return keys.split(/\+(?!$)/);
}

function keyOf({ key, code, altKey, shiftKey }: Press): string | null {
  if (MODIFIERS.includes(key)) return null;
  const isLetter = /^[a-z]$/i.test(key);
  const isAsPrinted = isLetter ? !altKey : /^[!-~]$/.test(key) && !altKey && !shiftKey;
  if (isAsPrinted) return key.toUpperCase();
  const printed = /^(?:Key|Digit)(.)$/.exec(code)?.[1] ?? PRINTED[code];
  if (printed !== undefined) return printed;
  return key === "" || key === "Dead" || key === "Unidentified" ? null : key;
}
