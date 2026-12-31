import {
  addObject,
  animateObjects,
  type AnimationName,
  blankFigure,
  type Box,
  type Figure,
  frameAt,
  ObjectKind,
  union,
} from "@present/figure";
import { type ComponentProps, useMemo } from "react";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";

import { measureText } from "../drawing/measure-text";
import { Slide } from "../drawing/slide";
import type { ElementName } from "./appearance";
import { ICON_AFTER } from "./common-icons";
import { useElements } from "./use-elements";
import { usePlayback } from "./use-playback";

const SHAPE = 4 / 3;
const NARROWEST = 19;
const AIR = 1.25;
const RESTING_AT = 0.6;

type PreviewTileProps = Omit<ComponentProps<"button">, "children"> & {
  sample: ElementName | ObjectKind;
  animation?: AnimationName;
  label: string;
  detail: string;
};

export function PreviewTile({ sample, animation, label, detail, ...props }: PreviewTileProps) {
  const t = useTranslations("Authoring");
  const elementNamed = useElements();
  const changed = sample === ObjectKind.Icon ? ICON_AFTER : t("changedText");
  const figure = useMemo(() => {
    const blank = blankFigure(measureText);
    const made = elementNamed(wholeFor(sample, animation));
    const still = addObject(blank, made, 0)?.figure ?? blank;
    const { objects } = still;
    const object = objects.find(({ shape }) => shape.kind === sample) ?? objects[0];
    if (!animation || !object) return still;
    return animateObjects(still, [object], animation, 0, changed)?.figure ?? still;
  }, [elementNamed, sample, animation, changed]);
  const { moment, isPlaying, show, play } = usePlayback();
  const [length = 0] = figure.stepLengths;
  const seconds = isPlaying || !animation ? moment.seconds : length * RESTING_AT;
  const drawing = useMemo(
    () => (
      <Slide
        aria-hidden
        frame={frameAt(figure, { step: 0, seconds })}
        area={areaOf(figure)}
        className="bg-transparent"
      />
    ),
    [figure, seconds],
  );
  const start = () => play({ step: 0, seconds: 0 }, [length]);
  const stop = () => show({ step: 0, seconds: Infinity });

  return (
    <Hint label={label} detail={detail}>
      <button
        type="button"
        onPointerEnter={start}
        onPointerLeave={stop}
        onFocus={start}
        onBlur={stop}
        className="flex flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] text-muted-foreground transition-opacity outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 aria-pressed:bg-select/15 aria-pressed:text-foreground"
        {...props}
      >
        {drawing}
        <span className="max-w-full truncate">{label}</span>
      </button>
    </Hint>
  );
}

function areaOf(figure: Figure): Box {
  const frames = [0, Infinity].map((seconds) => frameAt(figure, { step: 0, seconds }));
  const { x, y, width, height } = union(frames.flat().map(({ box }) => box));
  const across = Math.max(width, height * SHAPE, NARROWEST) * AIR;
  return { x, y, width: across, height: across / SHAPE };
}

function wholeFor(sample: ElementName | ObjectKind, animation: AnimationName | undefined) {
  if (animation === "swap" || sample === ObjectKind.Bar) return ObjectKind.Bars;
  if (sample === ObjectKind.Slice) return ObjectKind.Pie;
  return sample === ObjectKind.Cell ? ObjectKind.Table : sample;
}
