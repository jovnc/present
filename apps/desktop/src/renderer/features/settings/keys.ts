const isMac = navigator.userAgent.includes("Mac");

const HELD = isMac ? ["Shift", "Mod"] : ["Mod", "Shift"];
const CAPS: Record<string, string> = isMac ? { Mod: "⌘", Shift: "⇧" } : { Mod: "Ctrl" };

export function showKeys(keys: string): string {
  const parts = keys.split("+");
  return [...HELD.filter((held) => parts.includes(held)), ...parts.slice(-1)]
    .map((part) => CAPS[part] ?? part)
    .join(isMac ? "" : "+");
}
