import { anchorOf, boundsOf, type Box, boxOf, SLIDE_BOX, union } from "../objects/boxes";
import { isJoined } from "../objects/lines";
import { Adjust, FigureObject } from "../objects/object";
import { type End, ObjectKind, type PlannedChange } from "../objects/shape";
import { DIRECTIONS, type Point, Side } from "../objects/slide";
import type { Span } from "../syntax/tree";
import type { Run } from "./run";

export type Group = { objects: FigureObject[]; box: Box; anchor: Point };

export function groupOf(objects: FigureObject[], run: Run): Group {
  const drawn = objects.map((object) => ({ look: object.look, box: settledBox(object, run) }));
  return { objects, box: union(drawn.map(({ box }) => box)), anchor: anchorOf(drawn) };
}

export function canMove({ shape }: FigureObject): boolean {
  return "start" in shape ? !isJoined(shape) : !("chart" in shape);
}

export function wholeOf(object: FigureObject): FigureObject {
  return "chart" in object.shape ? object.shape.chart : object;
}

export function joinedBy({ shape }: FigureObject): FigureObject[] {
  if (!("start" in shape)) return [];
  return [shape.start, shape.end].flatMap((end) =>
    end instanceof FigureObject ? [wholeOf(end)] : [],
  );
}

export function toEdge({ box }: Group, edge: Side, gap: number): Point {
  const { x, y } = DIRECTIONS[edge];
  return {
    x: x && SLIDE_BOX.x + x * ((SLIDE_BOX.width - box.width) / 2 - gap) - box.x,
    y: y && SLIDE_BOX.y + y * ((SLIDE_BOX.height - box.height) / 2 - gap) - box.y,
  };
}

export function toPlace(
  group: Group,
  place: End,
  side: Side | undefined,
  gap: number,
  run: Run,
): Point {
  const { box, anchor } = group;
  const isObject = place instanceof FigureObject;
  if (!isObject && !side) return { x: place.x - anchor.x, y: place.y - anchor.y };
  const target = isObject ? settledBox(place, run) : { ...place, width: 0, height: 0 };
  const { x, y } = side ? DIRECTIONS[side] : { x: 0, y: 0 };
  const lineUp = x === 0 && y !== 0 ? edgeShift(group, target) : 0;
  return {
    x: target.x + x * ((target.width + box.width) / 2 + gap) - box.x + lineUp,
    y: target.y + y * ((target.height + box.height) / 2 + gap) - box.y,
  };
}

function edgeShift({ objects, box }: Group, target: Box): number {
  const [first] = objects;
  if (objects.length !== 1 || first?.shape.kind !== ObjectKind.Text) return 0;
  const slack = (target.width - box.width) / 2;
  if (first.shape.align === Side.Left) return -slack;
  return first.shape.align === Side.Right ? slack : 0;
}

function settledBox(object: FigureObject, { measure }: Run): Box {
  const boxes = new Map<FigureObject, Box>();
  const known = (each: FigureObject): Box => {
    const box = boxes.get(each) ?? boxOf(each, ({ look }) => look, known, measure);
    boxes.set(each, box);
    return box;
  };
  return boundsOf(object.shape, known(object));
}

export function placeBy(
  { objects }: Group,
  by: Point,
  call: Span,
  place: End | null | undefined,
  settings: readonly unknown[],
  run: Run,
) {
  const now = run.timeline.now();
  for (const object of objects) {
    const { look, initial, made, clips } = object;
    const to = { x: look.x + by.x, y: look.y + by.y };
    const isNew = made.step === now.step && made.seconds === now.seconds && clips.length === 0;
    if (isNew) for (const each of [look, initial]) Object.assign(each, to);
    else run.timeline.jump({ object, changes: moveChanges(to) }, call);
    recordPlacement(object, call, Adjust.Shift, place, settings, run);
  }
}

export function moveChanges({ x, y }: Point): PlannedChange[] {
  return [
    { property: "x", to: x },
    { property: "y", to: y },
  ];
}

export function recordPlacement(
  object: FigureObject,
  call: Span,
  adjust: Adjust,
  place: End | null | undefined,
  settings: readonly unknown[],
  { timeline, calls, statement }: Run,
) {
  const { x, y } = object.look;
  const before = object.placements.at(-1)?.against ?? null;
  const against = place instanceof FigureObject ? wholeOf(place) : null;
  object.placements.push({
    ...timeline.now(),
    x,
    y,
    call,
    lines: [...calls, statement],
    adjust,
    against: place === undefined ? before : against,
    asked: [...(place instanceof FigureObject ? [place] : [place?.x, place?.y]), ...settings],
  });
}
