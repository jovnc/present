import { animationsFor, type Figure, type Play, playSettings, replacePlay } from "@present/figure";
import { ChevronDown, Play as PlayIcon, Trash2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";

import { ANIMATION_COLORS } from "../timeline/kinds";
import { SHORTEST } from "../timeline/moments";
import { inHundredths } from "../timeline/scale";
import type { PlayActions } from "../timeline/use-play-actions";
import { useAnimationLabel } from "../use-animation-label";
import { useChangedWords } from "../use-changed-words";
import { useCommands } from "../use-commands";
import { AnimationTiles } from "./animation-tiles";
import { ColorPicker } from "./color-picker";
import { Picker } from "./picker";
import { WrittenField } from "./written-field";

type AnimationBarProps = {
  figure: Figure;
  play: Play;
  actions: PlayActions;
  onPlayStep: () => void;
};

export function AnimationBar({ figure, play, actions, onPlayStep }: AnimationBarProps) {
  const t = useTranslations("Authoring");
  const labelOf = useAnimationLabel();
  const wordsFor = useChangedWords();
  const command = useCommands();
  const { name, objects, step, start, end } = play;
  const words = wordsFor(objects);
  const offered = () =>
    animationsFor(figure, objects, step).filter(
      (each) => each === name || replacePlay(figure, play, each, words) !== null,
    );
  return (
    <div role="toolbar" aria-label={t("toolbar.animation")} className="flex items-center gap-0.5">
      <Picker
        className="w-96"
        trigger={
          <Button variant="ghost" size="sm">
            <span
              className="size-2.5 rounded-full"
              style={{ background: ANIMATION_COLORS[name] }}
            />
            {labelOf(name, objects)}
            <ChevronDown />
          </Button>
        }
      >
        {(close) => (
          <AnimationTiles
            names={offered()}
            objects={objects}
            onPick={(picked) => {
              if (picked !== name) actions.replace(picked, words);
              close();
            }}
          />
        )}
      </Picker>
      <SecondsField label={t("toolbar.starts")} value={start} least={0} onWrite={actions.startAt} />
      <SecondsField
        label={t("toolbar.lasts")}
        value={end - start}
        least={SHORTEST}
        onWrite={actions.lastFor}
      />
      {playSettings(figure, play).map((setting) =>
        setting.name === "color" ? (
          <ColorPicker
            key={setting.name}
            value={setting.value ?? undefined}
            onPick={(color) => actions.change("color", color)}
          />
        ) : (
          <WrittenField
            key={setting.name}
            label={t(`toolbar.${setting.name}`)}
            written={String(setting.value)}
            onWrite={(text) => actions.change(setting.name, Number(text))}
          />
        ),
      )}
      <span className="mx-1 h-5 w-px bg-border" />
      <ToolButton label={t("timeline.playStep")} onClick={onPlayStep}>
        <PlayIcon className="fill-current" />
      </ToolButton>
      <ToolButton {...command("delete")} className="hover:bg-destructive/10 hover:text-destructive">
        <Trash2 />
      </ToolButton>
    </div>
  );
}

type SecondsFieldProps = {
  label: string;
  value: number;
  least: number;
  onWrite: (seconds: number) => void;
};

const STEP = 0.1;

function SecondsField({ label, value, least, onWrite }: SecondsFieldProps) {
  const t = useTranslations("Authoring.toolbar");
  return (
    <WrittenField
      label={label}
      written={String(inHundredths(value))}
      unit={t("unit")}
      onStep={(by) => onWrite(Math.max(least, inHundredths(value + by * STEP)))}
      onWrite={(text) => onWrite(text.trim() === "" ? Number.NaN : Number(text))}
    />
  );
}
