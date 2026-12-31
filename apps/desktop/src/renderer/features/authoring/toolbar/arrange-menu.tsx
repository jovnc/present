import {
  AlignHorizontalSpaceBetween,
  AlignVerticalSpaceBetween,
  BringToFront,
  SendToBack,
  SquareStack,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";
import type { CommandName } from "@/features/commands/commands";

import { useCommands } from "../model/use-commands";
import { ALIGNMENTS } from "./alignments";
import { Picker } from "./picker";

export function ArrangeMenu() {
  const t = useTranslations("Authoring.toolbar");
  const command = useCommands();
  return (
    <Picker
      className="flex w-60 flex-col"
      trigger={
        <Button variant="ghost" size="sm">
          <SquareStack />
          {t("arrange")}
        </Button>
      }
    >
      {() => (
        <>
          <Choice name="bringToFront">
            <BringToFront />
          </Choice>
          <Choice name="sendToBack">
            <SendToBack />
          </Choice>
          <div className="my-1.5 grid grid-cols-6 justify-items-center border-y py-1.5">
            {ALIGNMENTS.map(({ name, Icon }) => (
              <ToolButton key={name} {...command(name)}>
                <Icon />
              </ToolButton>
            ))}
          </div>
          <Choice name="spreadAcross">
            <AlignHorizontalSpaceBetween />
          </Choice>
          <Choice name="spreadDown">
            <AlignVerticalSpaceBetween />
          </Choice>
        </>
      )}
    </Picker>
  );
}

function Choice({ name, children }: { name: CommandName; children: ReactNode }) {
  const { label, keys, ...button } = useCommands()(name);
  return (
    <Button variant="ghost" size="sm" className="justify-start gap-2 font-normal" {...button}>
      {children}
      {label}
      {keys && <kbd className="ml-auto font-sans text-xs text-muted-foreground">{keys}</kbd>}
    </Button>
  );
}
