import {
  type FigureObject,
  labelsOf,
  LineKind,
  ObjectKind,
  valuesOf,
  wholeOf,
} from "@present/figure";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/use-actions";
import { WrittenField } from "./written-field";

type DataFieldsProps = { object: FigureObject; actions: Actions };

export function DataFields({ object, actions }: DataFieldsProps) {
  const t = useTranslations("Authoring.toolbar");
  const { shape } = object;
  if ("value" in shape) {
    const value = String(shape.value);
    return (
      <WrittenField
        label={t("value")}
        written={value}
        onWrite={(text) => actions.editText(object, text)}
      />
    );
  }
  const values = valuesOf(object);
  if (values) {
    return (
      <>
        <WrittenField
          label={t("values")}
          written={values.join(", ")}
          onWrite={actions.changeValues}
        />
        <WrittenField
          label={t("labels")}
          written={labelsOf(object).join(", ")}
          placeholder={t("labelsExample")}
          onWrite={actions.changeLabels}
        />
      </>
    );
  }
  const table = wholeOf(object);
  if (table.shape.kind !== ObjectKind.Table) return null;
  const { rows, columns } = table.shape;
  const cell = table === object ? null : table.parts.indexOf(object);
  const row = cell === null ? rows - 1 : Math.floor(cell / columns);
  const column = cell === null ? columns - 1 : cell % columns;
  return (
    <>
      <Lines kind={LineKind.Rows} count={rows} index={row} actions={actions} table={table} />
      <Lines
        kind={LineKind.Columns}
        count={columns}
        index={column}
        actions={actions}
        table={table}
      />
    </>
  );
}

type LinesProps = {
  kind: LineKind;
  count: number;
  index: number;
  table: FigureObject;
  actions: Actions;
};

function Lines({ kind, count, index, table, actions }: LinesProps) {
  const t = useTranslations("Authoring.toolbar");
  return (
    <div className="flex items-center pl-1.5 text-xs text-muted-foreground">
      {t(kind)}
      <ToolButton
        size="icon-xs"
        className="ml-0.5"
        label={t(`${kind}Fewer`, { index: index + 1 })}
        disabled={count < 2}
        onClick={() => actions.removeLine(table, kind, index)}
      >
        <Minus />
      </ToolButton>
      <span className="min-w-4 text-center text-foreground tabular-nums">{count}</span>
      <ToolButton
        size="icon-xs"
        label={t(`${kind}More`, { index: index + 1 })}
        onClick={() => actions.addLine(table, kind, index)}
      >
        <Plus />
      </ToolButton>
    </div>
  );
}
