import type { Figure, FigureObject } from "@present/figure";
import { useMemo } from "react";

import type { Actions } from "../model/hooks/use-actions";
import { ArrangeSection } from "./arrange-section";
import { DataSection } from "./data-section";
import { sharedLook } from "./shared-look";
import { StyleSection } from "./style-section";
import { TextSection } from "./text-section";

type ObjectFormatProps = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  actions: Actions;
  dataRow: number | null;
  onDataShown: () => void;
};

export function ObjectFormat({ figure, step, selected, actions, ...data }: ObjectFormatProps) {
  const look = useMemo(() => sharedLook(figure, step, selected), [figure, step, selected]);
  const [only, ...others] = selected;
  return (
    <>
      <StyleSection look={look} selected={selected} onChange={actions.change} />
      <TextSection look={look} onChange={actions.change} />
      {only && others.length === 0 && <DataSection object={only} actions={actions} {...data} />}
      <ArrangeSection look={look} onChange={actions.change} />
    </>
  );
}
