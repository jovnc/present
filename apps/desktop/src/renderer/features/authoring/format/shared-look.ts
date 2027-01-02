import { type Figure, type FigureObject, frameAt, type Style, styleOf } from "@present/figure";

const SMALLEST = 1;

export function sharedLook(figure: Figure, step: number, selected: readonly FigureObject[]) {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const styles = selected.map((object) => styleOf(frame, object, figure.measure));
  const [first, ...others] = styles;
  const shared = <Name extends keyof Style>(name: Name): Style[Name] =>
    others.every((style) => style[name] === first?.[name]) ? first?.[name] : undefined;
  const painted = selected.flatMap(({ id, parts }) =>
    parts.length > 0 ? parts.map((part) => part.id) : id,
  );
  const [color, ...otherColors] = new Set(painted.map((id) => frame[id]?.look.color));
  const flag = (name: "solid" | "dashed" | "bold"): boolean | null =>
    styles.some((style) => style[name] === undefined)
      ? null
      : styles.every((style) => style[name] === true);
  return {
    color: otherColors.length === 0 ? color : undefined,
    solid: flag("solid"),
    dashed: flag("dashed"),
    bold: flag("bold"),
    text: styles.every(({ size }) => size !== undefined) ? sizesAround(shared("size")) : null,
  };
}

export type TextSizes = { size?: number; smaller?: number; larger?: number };

function sizesAround(size: number | undefined): TextSizes {
  if (size === undefined) return {};
  const larger = Math.floor(size) + 1;
  if (size <= SMALLEST) return { size, larger };
  return { size, larger, smaller: Math.max(SMALLEST, Math.ceil(size) - 1) };
}
