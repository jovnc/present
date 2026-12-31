export const COMMANDS = {
  playOrPause: "Space",
  goBack: ",",
  goForward: ".",
  goToStart: "Home",
  goToEnd: "End",
} as const satisfies Record<string, string>;

export type CommandName = keyof typeof COMMANDS;

const COMMAND_NAMES = Object.keys(COMMANDS).filter(isCommand);

export function commandWith(keys: string): CommandName | undefined {
  return COMMAND_NAMES.find((name) => COMMANDS[name] === keys);
}

function isCommand(name: string): name is CommandName {
  return Object.hasOwn(COMMANDS, name);
}
