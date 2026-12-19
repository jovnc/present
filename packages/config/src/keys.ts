export const SETTING_KEYS = new Set([
  "fullscreen",
  "pen",
  "ink-color",
  "ink-nib",
  "highlight-nib",
  "branding",
  "duration",
  "voice",
  "presenter-view",
  "presenter-notes",
  "use-recording",
  "markdown-theme",
]);

export const UNSUPPORTED_STEP_KEYS = new Set([
  "return-to",
  "entrance",
  "from",
  "hide",
  "trigger",
  "duration",
  "advance",
  "timeline",
  "clear",
]);

const ELEMENT_KINDS = [
  "zoom",
  "spotlight",
  "text",
  "ink",
  "highlight",
  "veil",
  "say",
  "snapshot",
  "shot",
  "backdrop",
  "cursor",
  "point-at",
  "finger",
  "play",
] as const;

export type ElementKey = { kind: (typeof ELEMENT_KINDS)[number]; name: string | null };

const ELEMENT_KEY = new RegExp(`^(${ELEMENT_KINDS.join("|")})(?:\\s+(.+))?$`);

export function parseElementKey(key: string): ElementKey | null {
  const match = ELEMENT_KEY.exec(key);
  if (!match) return null;
  const kind = ELEMENT_KINDS.find((candidate) => candidate === match[1]);
  return kind ? { kind, name: match[2]?.trim() ?? null } : null;
}
