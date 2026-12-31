import { type FigureObject, labelsOf, valuesOf } from "@present/figure";
import { Minus, Plus } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { placesInTable } from "../model/tables";
import type { Actions } from "../model/use-actions";
import { Row } from "./row";
import { Section } from "./section";
import { WrittenInput } from "./written-input";

type DataSectionProps = { object: FigureObject; actions: Actions };

export function DataSection({ object, actions }: DataSectionProps) {
  const t = useTranslations("Authoring.format");
  const values = valuesOf(object);
  const inTable = placesInTable(object);
  if (!inTable && !values && !("value" in object.shape)) return null;
  return (
    <Section title={t("data")}>
      {"value" in object.shape && (
        <Row label={t("value")}>
          <WrittenInput
            label={t("value")}
            written={String(object.shape.value)}
            onWrite={(text) => actions.editText(object, text)}
            className="w-20"
          />
        </Row>
      )}
      {values && (
        <>
          <Row label={t("values")}>
            <WrittenInput
              label={t("values")}
              written={values.join(", ")}
              onWrite={actions.changeValues}
            />
          </Row>
          <Row label={t("labels")}>
            <WrittenInput
              label={t("labels")}
              written={labelsOf(object).join(", ")}
              placeholder={t("labelsExample")}
              onWrite={actions.changeLabels}
            />
          </Row>
        </>
      )}
      {inTable?.places.map(({ kind, index, count }) => (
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
      ))}
    </Section>
  );
}
