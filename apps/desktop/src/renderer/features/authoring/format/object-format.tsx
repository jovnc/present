import { animationsFor, type Figure, type FigureObject } from "@present/figure";
import { useMemo } from "react";
import { useTranslations } from "use-intl";

import type { Actions } from "../model/hooks/use-actions";
import { AnimationTiles } from "./animation-tiles";
import { ArrangeSection } from "./arrange-section";
import { DataSection } from "./data-section";
import { Section } from "./section";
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
  const t = useTranslations("Authoring.format");
  const look = useMemo(() => sharedLook(figure, step, selected), [figure, step, selected]);
  const animations = useMemo(() => animationsFor(figure, selected, step), [figure, step, selected]);
  const [only, ...others] = selected;
  return (
    <>
      <StyleSection look={look} selected={selected} onChange={actions.change} />
      <TextSection bold={look.bold} sizes={look.text} onChange={actions.change} />
      {only && others.length === 0 && <DataSection object={only} actions={actions} {...data} />}
      <ArrangeSection />
      <Section title={t("animate")}>
        <AnimationTiles names={animations} objects={selected} onPick={actions.animate} />
      </Section>
    </>
  );
}
