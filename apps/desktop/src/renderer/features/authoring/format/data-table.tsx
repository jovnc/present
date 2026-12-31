import { type DataRow, type FigureObject, labelsOf, ObjectKind, valuesOf } from "@present/figure";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";

import { WrittenInput } from "./written-input";

type DataTableProps = {
  chart: FigureObject;
  shownRow: number | null;
  onShown: () => void;
  onChange: (rows: DataRow[], isRename: boolean) => void;
};

export function DataTable({ chart, shownRow, onShown, onChange }: DataTableProps) {
  const t = useTranslations("Authoring.format");
  const list = useRef<HTMLUListElement>(null);
  const added = useRef<number>(null);
  const labels = labelsOf(chart);
  const rows = (valuesOf(chart) ?? []).map((value, index) => ({
    label: labels[index] ?? "",
    value,
  }));
  const fewest = chart.shape.kind === ObjectKind.Plot ? 2 : 1;
  const change = (index: number, changed: Partial<DataRow>) =>
    onChange(
      rows.map((row, at) => (at === index ? { ...row, ...changed } : row)),
      "label" in changed,
    );
  const moveUp = (index: number) =>
    onChange(rows.toSpliced(index - 1, 2, ...rows.slice(index - 1, index + 1).toReversed()), false);

  useEffect(() => {
    if (shownRow === null) return;
    focusValue(list.current, shownRow);
    onShown();
  }, [shownRow, onShown]);

  useEffect(() => {
    if (added.current === rows.length - 1) focusValue(list.current, added.current);
    added.current = null;
  }, [rows.length]);

  return (
    <>
      <div className="grid grid-cols-[1fr_4.5rem_5.25rem] gap-1 pb-1 text-xs text-muted-foreground">
        <span>{t("label")}</span>
        <span>{t("number")}</span>
      </div>
      <ul ref={list} className="flex flex-col gap-1">
        {rows.map(({ label, value }, index) => (
          <li key={index} className="group/row grid grid-cols-[1fr_4.5rem_auto] items-center gap-1">
            <WrittenInput
              label={t("labelOf", { row: index + 1 })}
              written={label}
              onWrite={(text) => change(index, { label: text.trim() })}
            />
            <WrittenInput
              label={t("numberOf", { row: index + 1 })}
              written={String(value)}
              onWrite={(text) =>
                change(index, { value: text.trim() === "" ? Number.NaN : Number(text) })
              }
            />
            <span className="flex opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100">
              <ToolButton label={t("moveUp")} disabled={index === 0} onClick={() => moveUp(index)}>
                <ArrowUp />
              </ToolButton>
              <ToolButton
                label={t("moveDown")}
                disabled={index === rows.length - 1}
                onClick={() => moveUp(index + 1)}
              >
                <ArrowDown />
              </ToolButton>
              <ToolButton
                label={t("deleteRow")}
                disabled={rows.length <= fewest}
                onClick={() => onChange(rows.toSpliced(index, 1), false)}
              >
                <X />
              </ToolButton>
            </span>
          </li>
        ))}
      </ul>
      <Button
        variant="outline"
        size="sm"
        className="mt-1.5 w-full"
        onClick={() => {
          added.current = rows.length;
          onChange([...rows, { label: "", value: rows.at(-1)?.value ?? 1 }], false);
        }}
      >
        <Plus />
        {t("addRow")}
      </Button>
    </>
  );
}

function focusValue(list: HTMLUListElement | null, row: number) {
  const input = list?.children[row]?.querySelectorAll("input")[1];
  input?.focus();
  input?.select();
}
