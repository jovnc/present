import { RotateCcw, X } from "lucide-react";
import { type KeyboardEvent, useRef } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";
import type { CommandName } from "@/features/commands/commands";
import { keysOf, showKeys } from "@/features/commands/keys";
import { cn } from "@/lib/utils";

import { type Asking, AskingKind } from "./asking";
import { KeyCaps } from "./key-caps";

type ShortcutRowProps = {
  name: CommandName;
  keys: string | null;
  isChanged: boolean;
  asking: Asking | null;
  onListen: () => void;
  onStop: () => void;
  onPress: (keys: string) => void;
  onTake: (keys: string) => void;
  onRemove: () => void;
  onReset: () => void;
};

export function ShortcutRow({ name, keys, isChanged, asking, ...actions }: ShortcutRowProps) {
  const t = useTranslations("Settings");
  const button = useRef<HTMLButtonElement>(null);
  const label = t(`commands.${name}`);
  const shown = keys ? showKeys(keys) : t("noKeys");
  const isListening = asking?.kind === AskingKind.Listening;

  const andReturn = (act: () => void) => () => {
    button.current?.focus();
    act();
  };
  const cancel = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    andReturn(actions.onStop)();
  };
  const listen = (event: KeyboardEvent) => {
    if (!isListening) return;
    event.preventDefault();
    event.stopPropagation();
    const pressed = keysOf(event.nativeEvent);
    if (pressed === "Escape") actions.onStop();
    else if (pressed !== null && !event.repeat) actions.onPress(pressed);
  };

  return (
    <li className="group/row">
      <div className="flex h-9 items-center gap-1 pl-1.5">
        <span className="mr-auto truncate">{label}</span>
        {keys && !isListening && (
          <ToolButton
            size="icon-xs"
            label={t("removeKeys", { name: label })}
            className="text-muted-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100"
            onClick={andReturn(actions.onRemove)}
          >
            <X />
          </ToolButton>
        )}
        {isChanged && (
          <ToolButton
            size="icon-xs"
            label={t("resetKeys", { name: label })}
            className="text-muted-foreground"
            onClick={andReturn(actions.onReset)}
          >
            <RotateCcw />
          </ToolButton>
        )}
        <button
          ref={button}
          type="button"
          aria-label={
            isListening
              ? t("pressKeysFor", { name: label })
              : t("changeKeys", { name: label, keys: shown })
          }
          onClick={actions.onListen}
          onKeyDown={listen}
          onBlur={() => isListening && actions.onStop()}
          className={cn(
            "flex h-7 min-w-9 items-center justify-end rounded-md px-1.5 text-xs text-muted-foreground outline-none hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring",
            isListening &&
              "bg-select/12 px-2.5 text-select ring-1 ring-select focus-visible:ring-1 focus-visible:ring-select",
          )}
        >
          {isListening ? t("pressKeys") : keys ? <KeyCaps keys={keys} /> : shown}
        </button>
      </div>
      {isListening && asking.refused && (
        <p role="alert" className="pb-2 pl-1.5 text-xs text-destructive">
          {t("reserved", { keys: showKeys(asking.refused) })}
        </p>
      )}
      {asking?.kind === AskingKind.Taken && (
        <div className="flex items-center gap-1.5 px-1.5 pb-2 text-xs">
          <span role="alert" className="mr-auto">
            {t("taken", {
              keys: showKeys(asking.keys),
              name: t(`commands.${asking.owner}`),
            })}
          </span>
          <Button size="xs" variant="ghost" onKeyDown={cancel} onClick={andReturn(actions.onStop)}>
            {t("cancel")}
          </Button>
          <Button
            size="xs"
            ref={focus}
            onKeyDown={cancel}
            onClick={andReturn(() => actions.onTake(asking.keys))}
          >
            {t("useHere")}
          </Button>
        </div>
      )}
    </li>
  );
}

function focus(element: HTMLElement | null) {
  element?.focus();
}
