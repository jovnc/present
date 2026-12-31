export const COMMANDS = {
  addText: "T",
  addBox: "R",
  addCircle: "O",
  addDiamond: "D",
  addLine: "L",
  addArrow: "A",
  searchElements: "/",
  duplicate: "Mod+D",
  delete: "Backspace",
  bold: "Mod+B",
  largerText: "Mod+Shift+.",
  smallerText: "Mod+Shift+,",
  bringToFront: "]",
  sendToBack: "[",
  group: "Mod+G",
  ungroup: "Mod+Shift+G",
  alignLeft: "Alt+A",
  alignRight: "Alt+D",
  alignTop: "Alt+W",
  alignBottom: "Alt+S",
  centreAcross: "Alt+H",
  centreDown: "Alt+V",
  spreadAcross: "Alt+Shift+H",
  spreadDown: "Alt+Shift+V",
  fadeIn: "F",
  playOrPause: "Space",
  goBack: ",",
  goForward: ".",
  goToStart: "Home",
  goToEnd: "End",
  addStep: "Mod+Enter",
  toggleCode: "Mod+\\",
  toggleTimeline: "Mod+J",
  zoomIn: "Mod+=",
  zoomOut: "Mod+-",
} as const satisfies Record<string, string>;

export type CommandName = keyof typeof COMMANDS;

const COMMAND_NAMES = Object.keys(COMMANDS).filter(isCommand);

export function commandWith(keys: string): CommandName | undefined {
  return COMMAND_NAMES.find((name) => COMMANDS[name] === keys);
}

function isCommand(name: string): name is CommandName {
  return Object.hasOwn(COMMANDS, name);
}
