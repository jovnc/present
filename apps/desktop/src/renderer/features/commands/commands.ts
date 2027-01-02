import type { Settings } from "@shared/features/settings/settings";

export enum CommandGroup {
  Add = "add",
  Edit = "edit",
  Arrange = "arrange",
  Animate = "animate",
  Play = "play",
  View = "view",
}

type Command = { group: CommandGroup; keys: string | null };

export const COMMANDS = {
  addText: { group: CommandGroup.Add, keys: "T" },
  addBox: { group: CommandGroup.Add, keys: "R" },
  addCircle: { group: CommandGroup.Add, keys: "O" },
  addDiamond: { group: CommandGroup.Add, keys: "D" },
  addLine: { group: CommandGroup.Add, keys: "L" },
  addArrow: { group: CommandGroup.Add, keys: "A" },
  searchElements: { group: CommandGroup.Add, keys: "/" },
  duplicate: { group: CommandGroup.Edit, keys: "Mod+D" },
  delete: { group: CommandGroup.Edit, keys: "Backspace" },
  copyStyle: { group: CommandGroup.Edit, keys: "Mod+Shift+C" },
  pasteStyle: { group: CommandGroup.Edit, keys: "Mod+Shift+V" },
  bold: { group: CommandGroup.Edit, keys: "Mod+B" },
  italic: { group: CommandGroup.Edit, keys: "Mod+I" },
  underline: { group: CommandGroup.Edit, keys: "Mod+U" },
  largerText: { group: CommandGroup.Edit, keys: "Mod+Shift+." },
  smallerText: { group: CommandGroup.Edit, keys: "Mod+Shift+," },
  bringToFront: { group: CommandGroup.Arrange, keys: "]" },
  sendToBack: { group: CommandGroup.Arrange, keys: "[" },
  group: { group: CommandGroup.Arrange, keys: "Mod+G" },
  ungroup: { group: CommandGroup.Arrange, keys: "Mod+Shift+G" },
  alignLeft: { group: CommandGroup.Arrange, keys: "Alt+A" },
  alignRight: { group: CommandGroup.Arrange, keys: "Alt+D" },
  alignTop: { group: CommandGroup.Arrange, keys: "Alt+W" },
  alignBottom: { group: CommandGroup.Arrange, keys: "Alt+S" },
  centreAcross: { group: CommandGroup.Arrange, keys: "Alt+H" },
  centreDown: { group: CommandGroup.Arrange, keys: "Alt+V" },
  spreadAcross: { group: CommandGroup.Arrange, keys: "Alt+Shift+H" },
  spreadDown: { group: CommandGroup.Arrange, keys: "Alt+Shift+V" },
  fadeIn: { group: CommandGroup.Animate, keys: "F" },
  fadeOut: { group: CommandGroup.Animate, keys: null },
  draw: { group: CommandGroup.Animate, keys: null },
  grow: { group: CommandGroup.Animate, keys: null },
  glide: { group: CommandGroup.Animate, keys: null },
  recolour: { group: CommandGroup.Animate, keys: null },
  pulse: { group: CommandGroup.Animate, keys: null },
  playOrPause: { group: CommandGroup.Play, keys: "Space" },
  present: { group: CommandGroup.Play, keys: "Mod+Shift+Enter" },
  presentFromStep: { group: CommandGroup.Play, keys: "Mod+Alt+Enter" },
  goBack: { group: CommandGroup.Play, keys: "," },
  goForward: { group: CommandGroup.Play, keys: "." },
  goToStart: { group: CommandGroup.Play, keys: "Home" },
  goToEnd: { group: CommandGroup.Play, keys: "End" },
  addStep: { group: CommandGroup.Play, keys: "Mod+Enter" },
  togglePanel: { group: CommandGroup.View, keys: "Mod+\\" },
  toggleTimeline: { group: CommandGroup.View, keys: "Mod+J" },
  zoomIn: { group: CommandGroup.View, keys: "Mod+=" },
  zoomOut: { group: CommandGroup.View, keys: "Mod+-" },
  openShortcuts: { group: CommandGroup.View, keys: "?" },
} as const satisfies Record<string, Command>;

export type CommandName = keyof typeof COMMANDS;
type Shortcuts = Settings["shortcuts"];

export const COMMAND_NAMES = Object.keys(COMMANDS).filter(isCommand);

const ARROW_KEYS = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"] as const;

export const FIXED_SHORTCUTS = [
  { label: "Menu.newFigure", keys: ["Mod+N"] },
  { label: "Menu.open", keys: ["Mod+O"] },
  { label: "Menu.save", keys: ["Mod+S"] },
  { label: "Settings.title", keys: ["Mod+,"] },
  { label: "Menu.undo", keys: ["Mod+Z"] },
  { label: "Menu.redo", keys: ["Mod+Shift+Z"] },
  { label: "Authoring.canvas.cut", keys: ["Mod+X"] },
  { label: "Authoring.canvas.copy", keys: ["Mod+C"] },
  { label: "Authoring.canvas.paste", keys: ["Mod+V"] },
  { label: "Authoring.canvas.selectAll", keys: ["Mod+A"] },
  { label: "Authoring.canvas.editText", keys: ["Enter"] },
  { label: "Settings.deselect", keys: ["Escape"] },
  { label: "Settings.nudge", keys: ARROW_KEYS },
  { label: "Settings.changeStep", keys: ARROW_KEYS },
] as const;

const RESERVED: readonly string[] = [
  ...FIXED_SHORTCUTS.flatMap(({ keys }) => keys),
  ...ARROW_KEYS.map((key) => `Shift+${key}`),
  "Delete",
  "Tab",
  "Shift+Tab",
  "Mod+Q",
  "Mod+W",
  "Mod+M",
  "Mod+H",
  "Mod+Alt+H",
];

export function isReserved(keys: string): boolean {
  return RESERVED.includes(keys);
}

export function keysFor(name: CommandName, shortcuts: Shortcuts): string | null {
  const own = shortcuts[name];
  return own === undefined ? COMMANDS[name].keys : own;
}

export function commandWith(keys: string, shortcuts: Shortcuts): CommandName | undefined {
  return COMMAND_NAMES.find((name) => keysFor(name, shortcuts) === keys);
}

export function withKeys(shortcuts: Shortcuts, name: CommandName, keys: string | null): Shortcuts {
  const owner = keys === null ? undefined : commandWith(keys, shortcuts);
  return { ...shortcuts, ...(owner && ownKeys(owner, null)), ...ownKeys(name, keys) };
}

function ownKeys(name: CommandName, keys: string | null): Shortcuts {
  return { [name]: keys === COMMANDS[name].keys ? undefined : keys };
}

function isCommand(name: string): name is CommandName {
  return Object.hasOwn(COMMANDS, name);
}
