import { type FigureObject, valuesOf, wholeOf } from "@present/figure";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/hooks/use-actions";
import { placesInTable } from "../model/tables";
import { DataTable } from "./data-table";
import { Row } from "./row";
import { Section } from "./section";

type DataSectionProps = {
  object: FigureObject;
  actions: Actions;
  dataRow: number | null;
  onDataShown: () => void;
};

export function DataSection({ object, actions, dataRow, onDataShown }: DataSectionProps) {
  const t = useTranslations("Authoring.format");
  const chart = wholeOf(object);
  const inTable = placesInTable(object);
  if (!inTable && !valuesOf(chart)) return null;
  return (
    <Section title={t("data")}>
      {inTable ? (
        inTable.places.map(({ kind, index, count }) => (
          <Row key={kind} label={t(kind)}>
            <ToolButton
              label={t(`${kind}Fewer`, { index: index + 1 })}
              disabled={count < 2}
              onClick={() => actions.removeLine(inTable.table, kind, index)}
            >
              <Minus />
            </ToolButton>
            <span className="min-w-6 text-center text-sm tabular-nums">{count}</span>
            <ToolButton
              label={t(`${kind}More`, { index: index + 1 })}
              onClick={() => actions.addLine(inTable.table, kind, index)}
            >
              <Plus />
            </ToolButton>
          </Row>
        ))
      ) : (
        <DataTable
          chart={chart}
          shownRow={dataRow}
          onShown={onDataShown}
          onChange={(rows, isRename) => actions.changeRows(chart, rows, isRename)}
        />
      )}
    </Section>
  );
}
