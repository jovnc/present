import {
  addObject,
  animateObjects,
  type AnimationName,
  blankFigure,
  type Box,
  type Figure,
  frameAt,
  type NewObject,
  ObjectKind,
  union,
} from "@present/figure";
import { type ComponentProps, useMemo } from "react";
import { useTranslations } from "use-intl";

import { usePlayback } from "@/features/slide/hooks/use-playback";
import { measureText } from "@/features/slide/measure-text";
import { Slide } from "@/features/slide/slide";

import type { ElementName } from "./appearance";
import { ICON_AFTER } from "./common-icons";
import { useElements } from "./hooks/use-elements";
import { Tile } from "./tile";

const IMAGE: NewObject = { kind: ObjectKind.Icon, contents: "image" };
const SHAPE = 4 / 3;
const NARROWEST = 19;
const AIR = 1.25;
const RESTING_AT = 0.6;

type PreviewTileProps = Omit<ComponentProps<"button">, "children"> & {
  sample: ElementName | ObjectKind;
  animation?: AnimationName;
  label: string;
};

export function PreviewTile({ sample, animation, label, ...props }: PreviewTileProps) {
  const t = useTranslations("Authoring");
  const elementNamed = useElements();
  const changed = sample === ObjectKind.Icon ? ICON_AFTER : t("changedText");
  const figure = useMemo(() => {
    const blank = blankFigure(measureText);
    const isImage = sample === ObjectKind.Image;
    const made = isImage ? IMAGE : elementNamed(wholeFor(sample, animation));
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
    <Tile
      label={label}
      onPointerEnter={start}
      onPointerLeave={stop}
      onFocus={start}
      onBlur={stop}
      {...props}
    >
      {drawing}
    </Tile>
  );
}

function areaOf(figure: Figure): Box {
  const frames = [0, Infinity].map((seconds) => frameAt(figure, { step: 0, seconds }));
  const { x, y, width, height } = union(frames.flat().map(({ box }) => box));
  const across = Math.max(width, height * SHAPE, NARROWEST) * AIR;
  return { x, y, width: across, height: across / SHAPE };
}

function wholeFor(
  sample: Exclude<ElementName | ObjectKind, ObjectKind.Image>,
  animation: AnimationName | undefined,
) {
  if (animation === "swap" || sample === ObjectKind.Bar) return ObjectKind.Bars;
  if (sample === ObjectKind.Slice) return ObjectKind.Pie;
  return sample === ObjectKind.Cell ? ObjectKind.Table : sample;
}
