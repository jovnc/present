import { createContext, useContext } from "react";
import { useTranslations } from "use-intl";

import { type CommandName, keysFor } from "@/features/settings/commands";
import { showKeys } from "@/features/settings/keys";
import { useSettings } from "@/features/settings/use-settings";

export type Handlers = Partial<Record<CommandName, () => unknown>>;

export const CommandHandlers = createContext<Handlers>({});

export function useCommands() {
  const t = useTranslations("Settings.commands");
  const { shortcuts } = useSettings();
  const handlers = useContext(CommandHandlers);
  return (name: CommandName) => {
    const keys = keysFor(name, shortcuts);
    const onClick = handlers[name];
    return { label: t(name), keys: keys && showKeys(keys), disabled: !onClick, onClick };
  };
}
