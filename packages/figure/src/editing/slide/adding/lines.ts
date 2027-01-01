import { frameAt } from "../../../animation/frame";
import { isJoined } from "../../../objects/lines";
import { FigureObject, type Moment } from "../../../objects/object";
import type { End, ObjectKind } from "../../../objects/shape";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { argumentOf, LINE_ENDS } from "../../program/calls";
import {
  applyEdits,
  below,
  type Edit,
  edited,
  linesWithout,
  writePoint,
} from "../../program/edits";
import { freeName, makerOf, pathAfter } from "../../program/names";
import { describe, isNear } from "../moving/positions";
import { nameObjects } from "./groups";
import { type Addition, addLines, objectsMadeIn } from "./insert";

export type LineEnd = 0 | 1;

const ROUNDING = 1e-3;

export function moveEnd(
  figure: Figure,
  { id, shape, made }: FigureObject,
  moment: Moment,
  end: LineEnd,
  place: Point,
): Figure | null {
  const given = argumentOf(figure.program, made.call, LINE_ENDS[end], LINE_ENDS);
  const drawn = frameAt(figure, moment)[id];
  if (!given || !drawn || !("start" in shape)) return null;
  const { start } = shape;
  const isLoose = !isJoined(shape) && !(start instanceof FigureObject);
  const shift = isLoose ? { x: drawn.look.x - start.x, y: drawn.look.y - start.y } : { x: 0, y: 0 };
  const insert = writePoint({ x: place.x - shift.x, y: place.y - shift.y });
  const next = edited(figure, [{ from: given.value.from, to: given.value.to, insert }]);
  const moved = next && frameAt(next, moment)[id]?.line?.ends[end];
  const isAlone = next?.objects.every((object) => {
    const before = figure.objects[object.id];
    return object.id === id || (before && describe(before) === describe(object));
  });
  const isThere = moved && isNear(moved.x, place.x, ROUNDING) && isNear(moved.y, place.y, ROUNDING);
  return isAlone && isThere ? next : null;
}

export function joinEnd(
  figure: Figure,
  line: FigureObject,
  end: LineEnd,
  target: FigureObject,
): { figure: Figure; id: number } | null {
  const named = nameObjects(figure, [target]);
  const [own, other] = [named?.objects[line.id], named?.objects[target.id]];
  if (!named || !own || !other) return null;
  const { program, objects } = named;
  const [maker, earlier] = [makerOf(named, own), makerOf(named, other)];
  const given = argumentOf(program, own.made.call, LINE_ENDS[end], LINE_ENDS);
  if (!maker || !earlier || !given) return null;
  const path = pathAfter(named, earlier, other);
  if (path === null) return null;

  const joinedIn = (next: Figure | null, id: number, targetId: number) => {
    const shape = next?.objects[id]?.shape;
    const held = shape && "start" in shape ? [shape.start, shape.end][end] : null;
    return next && held === next.objects[targetId] ? { figure: next, id } : null;
  };
  const edit: Edit = { from: given.value.from, to: given.value.to, insert: path };
  if (maker.from > earlier.from) return joinedIn(edited(named, [edit]), line.id, target.id);
  const { source } = program;
  const inside = { ...edit, from: edit.from - maker.from, to: edit.to - maker.from };
  const written = applyEdits(source.slice(maker.from, maker.to), [inside]);
  const joined = edited(named, [...linesWithout(source, [maker]), below(source, earlier, written)]);
  const last = objects.findLast((object) => makerOf(named, object) === earlier);
  const moved = objects.filter((object) => makerOf(named, object) === maker);
  return last ? joinedIn(joined, last.id, target.id - moved.length) : null;
}

export function joinObjects(
  figure: Figure,
  kind: ObjectKind.Line | ObjectKind.Arrow,
  ends: readonly End[],
  step: number,
): Addition | null {
  const named = nameObjects(
    figure,
    ends.filter((end) => end instanceof FigureObject),
  );
  if (!named) return null;
  const paths = ends.map((end) => {
    if (!(end instanceof FigureObject)) return writePoint(end);
    const object = named.objects[end.id];
    const maker = object && makerOf(named, object);
    return maker ? pathAfter(named, maker, object) : null;
  });
  const names = new Set(named.names.keys());
  const lines = paths.slice(1).map((path, index) => {
    const name = freeName(kind.toLowerCase(), names);
    names.add(name);
    return `${name} = ${kind}(${paths[index]}, ${path})`;
  });
  const addition = addLines(named, lines.join("\n"), step);
  if (!addition) return null;
  const made = objectsMadeIn(addition);
  const others = addition.figure.objects.filter((object) => !made.includes(object));
  const wanted = ends.map((end) => (end instanceof FigureObject ? others[end.id] : end));
  const isJoining = made.every(
    ({ shape }, index) =>
      "start" in shape &&
      isSameEnd(shape.start, wanted[index]) &&
      isSameEnd(shape.end, wanted[index + 1]),
  );
  return isJoining ? addition : null;
}

function isSameEnd(given: End, wanted: End | undefined): boolean {
  return wanted instanceof FigureObject ? given === wanted : !(given instanceof FigureObject);
}
