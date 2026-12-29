export const COMMANDS = {
  addText: "T",
  addBox: "R",
  addCircle: "O",
  addDiamond: "D",
  addLine: "L",
  addArrow: "A",
  searchElements: "/",
  playOrPause: "Space",
  goBack: ",",
  goForward: ".",
  goToStart: "Home",
  goToEnd: "End",
  toggleCode: "Mod+\\",
} as const satisfies Record<string, string>;

export type CommandName = keyof typeof COMMANDS;

const COMMAND_NAMES = Object.keys(COMMANDS).filter(isCommand);

export function commandWith(keys: string): CommandName | undefined {
  return COMMAND_NAMES.find((name) => COMMANDS[name] === keys);
}

function isCommand(name: string): name is CommandName {
  return Object.hasOwn(COMMANDS, name);
}
