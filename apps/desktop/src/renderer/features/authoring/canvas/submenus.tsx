import { animationsFor, type Figure, type FigureObject } from "@present/figure";
import { AlignStartVertical, Minus, Plus, Sparkles, Table } from "lucide-react";
import { useTranslations } from "use-intl";

import { MenuItem } from "@/components/menu-item";
import { Submenu } from "@/components/submenu";
import { ContextMenuSeparator } from "@/components/ui/context-menu";

import { ALIGNMENTS, SPREADS } from "../model/alignments";
import { EFFECT_COLORS, EFFECTS } from "../model/appearance";
import type { Actions } from "../model/hooks/use-actions";
import { useAnimationLabel } from "../model/hooks/use-animation-label";
import { useCommands } from "../model/hooks/use-commands";
import { placesInTable } from "../model/tables";

type AnimateMenuProps = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  onPick: Actions["animate"];
};

export function AnimateMenu(props: AnimateMenuProps) {
  const t = useTranslations("Authoring.format");
  return (
    <Submenu icon={<Sparkles />} label={t("animate")}>
      <Animations {...props} />
    </Submenu>
  );
}

function Animations({ figure, step, selected, onPick }: AnimateMenuProps) {
  const labelOf = useAnimationLabel();
  return animationsFor(figure, selected, step).map((name) => (
    <MenuItem
      key={name}
      icon={
        <span
          className="mx-0.5 size-3 rounded-full"
          style={{ background: EFFECT_COLORS[EFFECTS[name]] }}
        />
      }
      label={labelOf(name, selected)}
      onClick={() => onPick(name)}
    />
  ));
}

export function AlignMenu() {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  return (
    <Submenu icon={<AlignStartVertical />} label={t("align")}>
      {ALIGNMENTS.map(({ name, Icon }) => (
        <MenuItem key={name} icon={<Icon />} {...command(name)} />
      ))}
      <ContextMenuSeparator />
      {SPREADS.map(({ name, Icon }) => (
        <MenuItem key={name} icon={<Icon />} {...command(name)} />
      ))}
    </Submenu>
  );
}

export function TableMenu({ object, actions }: { object: FigureObject; actions: Actions }) {
  const t = useTranslations("Authoring.format");
  const inTable = placesInTable(object);
  if (!inTable) return null;
  const { table, places } = inTable;
  return (
    <Submenu icon={<Table />} label={t("rowsAndColumns")}>
      {places.map(({ kind, index }) => (
        <MenuItem
          key={kind}
          icon={<Plus />}
          label={t(`${kind}More`, { index: index + 1 })}
          onClick={() => actions.addLine(table, kind, index)}
        />
      ))}
      <ContextMenuSeparator />
      {places.map(({ kind, index, count }) => (
        <MenuItem
          key={kind}
          icon={<Minus />}
          label={t(`${kind}Fewer`, { index: index + 1 })}
          disabled={count < 2}
          onClick={() => actions.removeLine(table, kind, index)}
        />
      ))}
    </Submenu>
  );
}
