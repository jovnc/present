import { fail, FigureErrorCode } from "../errors";
import { type Ability, can } from "../objects/abilities";
import { ENTRANCES } from "../objects/effects";
import { isIcon } from "../objects/icons";
import type { FigureObject } from "../objects/object";
import { ObjectKind, type PlannedChange } from "../objects/shape";
import { Color } from "../objects/slide";
import type { Span } from "../syntax/tree";
import { isPlacement } from "./catalogue";
import { withoutMargin } from "./make";
import { type ArgumentsOf, readArguments, type Signature } from "./signature";
import type { Arguments } from "./values";

type About = { needs?: Ability; isEntrance?: boolean; example?: string };

type AnimationDefinition = About & { takes: Signature };

export const TIMING = {
  duration: { type: "nonNegative", default: 0.6 },
  delay: { type: "nonNegative", default: 0 },
} as const satisfies Signature;

export const ANIMATIONS = {
  fade_in: entrance("opacity"),
  fade_out: inPlace({}, () => [{ property: "opacity", to: 0 }]),
  draw: entrance("drawn", { needs: "draws" }),
  grow: entrance("grown", { needs: "grows" }),
  glide_to: {
    takes: {
      place: { type: "place", required: true },
      side: { type: "side" },
      gap: { type: "number", default: 2 },
      shift: { type: "point" },
      ...TIMING,
    },
    needs: "moves",
  },
  recolor: inPlace(
    { color: { type: "color", required: true } },
    (_, { color }) => [{ property: "color", to: color }],
    { needs: "recolors" },
  ),
  pulse: inPlace({ color: { type: "color", default: Color.Orange } }, (_, { color }) => [
    { property: "pulse", color },
  ]),
  change_to: inPlace(
    { text: { type: "words", required: true } },
    ({ look, shape }, { text }, at) => {
      if (shape.kind === ObjectKind.Icon && !isIcon(text)) {
        const wrong = { call: "change_to", name: "text", needs: "icon" } as const;
        fail(at, { code: FigureErrorCode.ArgumentWrong, ...wrong });
      }
      const to = shape.kind === ObjectKind.Code ? withoutMargin(text) : text;
      const { lines } = look;
      const isGone = lines !== null && lines.last > to.split("\n").length;
      return [
        { property: "text", to },
        ...(isGone ? [{ property: "lines" as const, to: null }] : []),
      ];
    },
    { needs: "hasWords" },
  ),
  highlight: inPlace(
    { line: { type: "whole", required: true }, last: { type: "whole" } },
    ({ look }, { line, last = line }, at) => {
      const count = look.text.split("\n").length;
      const outside = [line, last].find((number) => number < 1n || number > count);
      if (outside !== undefined) {
        fail(at, { code: FigureErrorCode.LineOutside, line: Number(outside), count });
      }
      const [first, second] = line < last ? [line, last] : [last, line];
      return [{ property: "lines", to: { first: Number(first), last: Number(second) } }];
    },
    { needs: "hasLines", example: "1" },
  ),
  swap: {
    takes: {
      first: { type: "whole", required: true },
      second: { type: "whole", required: true },
      ...TIMING,
    },
    needs: "swaps",
    example: "0, 1",
  },
} as const satisfies Record<string, AnimationDefinition>;

export type AnimationName = keyof typeof ANIMATIONS;

export function isAnimation(name: string): name is AnimationName {
  return Object.hasOwn(ANIMATIONS, name);
}

export function animationNamed(name: AnimationName): AnimationDefinition {
  return ANIMATIONS[name];
}

export function supports(kind: ObjectKind, name: string): boolean {
  if (!isAnimation(name)) return isPlacement(name) && can(kind, "moves");
  const { needs } = animationNamed(name);
  return needs === undefined || can(kind, needs);
}

function entrance(entering: (typeof ENTRANCES)[number], about: About = {}) {
  return inPlace(
    {},
    ({ look }) =>
      ENTRANCES.flatMap((property) => {
        if (property === entering) return { property, from: 0, to: 1 };
        return look[property] === 1 ? [] : { property, from: 1, to: 1 };
      }),
    { ...about, isEntrance: true },
  );
}

function inPlace<S extends Signature>(
  own: S,
  changesTo: (object: FigureObject, settings: ArgumentsOf<S>, at: Span) => PlannedChange[],
  about: About = {},
) {
  const takes = { ...own, ...TIMING };
  return {
    ...about,
    takes,
    read: (name: string, args: Arguments) => {
      const settings: ArgumentsOf<S> & ArgumentsOf<typeof TIMING> = readArguments(
        name,
        takes,
        args,
      );
      return {
        timing: settings,
        changes: (object: FigureObject) => changesTo(object, settings, args.at),
      };
    },
  };
}
