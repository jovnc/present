import { type Drawn, frameAt } from "../../../animation/frame";
import type { Box } from "../../../objects/boxes";
import { pointOn } from "../../../objects/lines";
import type { FigureObject } from "../../../objects/object";
import { boundaryOf, reachOf } from "../../../objects/outlines";
import { ObjectKind } from "../../../objects/shape";
import type { Point } from "../../../objects/slide";
import { rotationOf, turned } from "../../../objects/turning";
import type { Figure } from "../../../run";

const FILLED = new Set([ObjectKind.Bar, ObjectKind.Slice]);
const ALONG = sharesOf(200);
const ACROSS = sharesOf(30);

export function coversAnew(figure: Figure, inOrder: readonly FigureObject[]): boolean {
  const painted = inOrder.filter(({ parts }) => parts.length === 0);
  const swapped = painted.flatMap((above, index) =>
    painted
      .slice(index)
      .filter(({ id, shape }) => id < above.id && shape.layer === above.shape.layer)
      .filter((below) => isFilled(above) || isFilled(below))
      .map((below) => [above.id, below.id] as const),
  );
  if (swapped.length === 0) return false;
  return figure.stepLengths.some((_, step) => {
    const frame = frameAt(figure, { step, seconds: Infinity });
    const wholeOf = (drawn: Drawn) => {
      const { shape } = drawn.object;
      return (shape.kind === ObjectKind.Slice && frame[shape.chart.id]) || drawn;
    };
    return swapped.some((pair) => {
      const [above, below] = pair.flatMap((id) => frame[id] ?? []).filter(isSeen);
      if (!above || !below) return false;
      const outlines = [above, below].flatMap((each) => [each, wholeOf(each)]);
      return pointsIn(above, below).some((point) => outlines.every((each) => holds(each, point)));
    });
  });
}

function sharesOf(count: number): number[] {
  return Array.from({ length: count }, (_, index) => (index + 0.5) / count);
}

function isFilled({ shape }: FigureObject): boolean {
  return "solid" in shape ? shape.solid : FILLED.has(shape.kind);
}

function isSeen({ visible, look }: Drawn): boolean {
  return visible && look.opacity > 0;
}

function pointsIn(one: Drawn, other: Drawn): Point[] {
  const line = one.line ?? other.line;
  return line ? ALONG.map((share) => pointOn(line, share)) : pointsInBoth(one.box, other.box);
}

function pointsInBoth(one: Box, other: Box): Point[] {
  const down = shared([one.y, one.height], [other.y, other.height]);
  return shared([one.x, one.width], [other.x, other.width]).flatMap((x) =>
    down.map((y) => ({ x, y })),
  );
}

function shared(...sides: [middle: number, size: number][]): number[] {
  const from = Math.max(...sides.map(([middle, size]) => middle - size / 2));
  const to = Math.min(...sides.map(([middle, size]) => middle + size / 2));
  return from < to ? ACROSS.map((share) => from + (to - from) * share) : [];
}

function holds({ object: { shape }, own, line }: Drawn, point: Point): boolean {
  const { x, y } = turned(point, own, -rotationOf(shape));
  const boundary = boundaryOf(shape.kind, "fills");
  const toward = { x: x - own.x, y: y - own.y };
  return line !== null || reachOf(boundary, own.width, own.height, toward) > 1;
}
