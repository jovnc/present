import { createContext, useContext } from "react";
import { useTranslations } from "use-intl";

import { type CommandName, COMMANDS } from "@/features/settings/commands";
import { showKeys } from "@/features/settings/keys";

export type Handlers = Partial<Record<CommandName, () => unknown>>;

export const CommandHandlers = createContext<Handlers>({});

export function useCommands() {
  const t = useTranslations("Settings.commands");
  const handlers = useContext(CommandHandlers);
  return (name: CommandName) => {
    const onClick = handlers[name];
    return { label: t(name), keys: showKeys(COMMANDS[name]), disabled: !onClick, onClick };
  };
}
