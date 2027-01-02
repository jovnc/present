import {
  animationsFor,
  type Figure,
  type Play,
  playSettings,
  replacePlay,
  takesColor,
} from "@present/figure";
import { Play as PlayIcon } from "lucide-react";
import { useMemo } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

import { useChangedWords } from "../model/hooks/use-changed-words";
import type { PlayActions } from "../model/hooks/use-play-actions";
import { inHundredths, SHORTEST } from "../model/seconds";
import { AnimationTiles } from "./animation-tiles";
import { ColorPicker } from "./color-picker";
import { Row } from "./row";
import { Section } from "./section";
import { WrittenInput } from "./written-input";

type AnimationFormatProps = {
  figure: Figure;
  play: Play;
  actions: PlayActions;
  onPlayStep: () => void;
};

export function AnimationFormat({ figure, play, actions, onPlayStep }: AnimationFormatProps) {
  const t = useTranslations("Authoring");
  const { name, objects, start, end } = play;
  const words = useChangedWords()(objects);
  const offered = useMemo(
    () =>
      animationsFor(figure, play.objects, play.step).filter(
        (each) => each === play.name || replacePlay(figure, play, each, words) !== null,
      ),
    [figure, play, words],
  );
  return (
    <>
      <Section title={t("format.timing")}>
        <SecondsRow label={t("format.starts")} value={start} least={0} onWrite={actions.startAt} />
        <SecondsRow
          label={t("format.lasts")}
          value={end - start}
          least={SHORTEST}
          onWrite={actions.lastFor}
        />
        {playSettings(figure, play).map((setting) =>
          setting.name === "color" ? (
            objects.some(takesColor) && (
              <ColorPicker
                key={setting.name}
                value={setting.value ?? undefined}
                onPick={(color) => actions.change("color", color)}
              />
            )
          ) : (
            <Row key={setting.name} label={t(`format.${setting.name}`)}>
              <WrittenInput
                label={t(`format.${setting.name}`)}
                written={String(setting.value)}
                onWrite={(text) => actions.change(setting.name, Number(text))}
                className="w-20"
              />
            </Row>
          ),
        )}
        <Button variant="outline" size="sm" className="mt-2 w-full" onClick={onPlayStep}>
          <PlayIcon className="fill-current" />
          {t("timeline.playStep")}
        </Button>
      </Section>
      <AnimationTiles
        names={offered}
        objects={objects}
        current={name}
        onPick={(picked) => {
          if (picked !== name) actions.replace(picked, words);
        }}
      />
    </>
  );
}

type SecondsRowProps = {
  label: string;
  value: number;
  least: number;
  onWrite: (seconds: number) => void;
};

const STEP = 0.1;

function SecondsRow({ label, value, least, onWrite }: SecondsRowProps) {
  const t = useTranslations("Authoring.format");
  return (
    <Row label={label}>
      <WrittenInput
        label={label}
        written={String(inHundredths(value))}
        onStep={(by) => onWrite(Math.max(least, inHundredths(value + by * STEP)))}
        onWrite={(text) => onWrite(text.trim() === "" ? Number.NaN : Number(text))}
        className="w-20"
      />
      <span className="pl-1.5 text-muted-foreground">{t("unit")}</span>
    </Row>
  );
}
