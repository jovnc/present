import {
  type Addition,
  addObject,
  type Box,
  copyObjects,
  dropAt,
  type End,
  type Figure,
  FigureObject,
  frameAt,
  isLine,
  joinEnd,
  joinObjects,
  type LineEnd,
  type Moment,
  type Mover,
  moverFor,
  type NewObject,
  ObjectKind,
  objectsMadeIn,
  pasteObjects,
  type Point,
  type Together,
  wholeOf,
} from "@present/figure";
import { useRef, useState } from "react";

import { useSettings } from "@/features/settings/use-settings";

import { seenIn } from "../model/selection";
import type { Refusal, Result } from "../model/use-outcomes";
import { edgeAt, type Label, numbersAt } from "./chart-knobs";
import { type Guide, snapMove, snapResize } from "./guides";
import { adjusted, cornerOf, type Handle, HandleKind } from "./handles";
import { boxesTouch, boxFrom, firstAlong, GRID, nearestTo, onGrid, onSlide } from "./places";
import { shapeBetween } from "./shape-between";

export enum GestureKind {
  Move = "move",
  Handle = "handle",
  Area = "area",
  Draw = "draw",
}

export enum MoveMode {
  Together = "together",
  Alone = "alone",
  Copy = "copy",
}

type GestureAction =
  | { kind: GestureKind.Move; mode: MoveMode }
  | { kind: GestureKind.Handle; handle: Handle }
  | { kind: GestureKind.Area }
  | { kind: GestureKind.Draw; made: NewObject };

type Gesture = {
  action: GestureAction;
  from: Figure;
  base: Figure;
  picked: readonly FigureObject[];
  start: Point;
  hasMoved: boolean;
  mover: Mover | null;
  result: Result | null;
};

type GesturesOptions = {
  figure: Figure;
  moment: Moment;
  onBegin: () => void;
  onRefuse: (reason: Refusal | null, together?: Together | null) => void;
  onArea: (touched: readonly FigureObject[]) => void;
  onFinish: (result: Result) => void;
};

type Shown = {
  preview: Figure | null;
  guides: readonly Guide[];
  area: Box | null;
  following: ReadonlySet<number>;
  joining: readonly number[];
  numbers: readonly Label[];
  picked: readonly FigureObject[] | null;
};

const CLICK_DISTANCE = 0.4;
const LEAST_DRAWN = 2;
const JOIN_REACH = 3;
const ARROW_OUT = 12;
const NOWHERE = { x: 0, y: 0 };
const IDLE: Shown = {
  preview: null,
  guides: [],
  area: null,
  following: new Set(),
  joining: [],
  numbers: [],
  picked: null,
};

export function useGestures({ figure, moment: shownAt, ...options }: GesturesOptions) {
  const { onBegin, onRefuse, onArea, onFinish } = options;
  const { step } = shownAt;
  const { snapping } = useSettings();
  const [shown, setShown] = useState(IDLE);
  const held = useRef<Gesture | null>(null);
  const moment = { step, seconds: Infinity };

  const start = (action: GestureAction, at: Point, picked: readonly FigureObject[] = []) => {
    const fresh = { hasMoved: false, mover: null, result: null };
    held.current = { action, from: figure, base: figure, picked, start: at, ...fresh };
  };

  const cancel = () => {
    held.current = null;
    setShown(IDLE);
  };

  const move = (at: Point, isEven: boolean) => {
    const gesture = held.current;
    if (!gesture) return;
    if (gesture.from !== figure) {
      cancel();
      return;
    }
    const by = { x: at.x - gesture.start.x, y: at.y - gesture.start.y };
    const { action, hasMoved } = gesture;
    const least = action.kind === GestureKind.Draw ? LEAST_DRAWN : CLICK_DISTANCE;
    gesture.hasMoved ||= Math.hypot(by.x, by.y) > least;
    if (!gesture.hasMoved) return;
    if (!hasMoved && action.kind !== GestureKind.Area) onBegin();
    if (action.kind === GestureKind.Area) sweep(boxFrom(gesture.start, at));
    else if (action.kind === GestureKind.Draw) draw(gesture, action.made, onSlide(at), isEven);
    else if (action.kind === GestureKind.Handle) {
      if (action.handle.kind === HandleKind.Connect) connect(gesture, onSlide(at));
      else adjust(gesture, action.handle, onSlide(at), isEven);
    } else {
      const isAcross = Math.abs(by.x) > Math.abs(by.y);
      const straight = isAcross ? { x: by.x, y: 0 } : { x: 0, y: by.y };
      carry(gesture, action.mode, isEven ? straight : by);
    }
  };

  const sweep = (area: Box) => {
    const touched = seenIn(frameAt(figure, shownAt)).filter(({ box }) => boxesTouch(area, box));
    setShown({ ...IDLE, area });
    onArea(touched.map(({ object }) => object));
  };

  const adjust = (gesture: Gesture, handle: Handle, to: Point, isEven: boolean) => {
    const [object, ...others] = gesture.picked;
    if (!object) return;
    const frame = frameAt(figure, moment);
    const chart = frame[wholeOf(object).id];
    if (handle.kind === HandleKind.Value && chart) {
      handle.edge = edgeAt(chart, handle.index, to, handle.edge);
    }
    const isSnapped =
      snapping && !isEven && others.length === 0 && handle.kind === HandleKind.Corner;
    const { guides, ...snapped } = isSnapped
      ? snapResize(frame, object, handle.grip, to)
      : { to, grid: { x: GRID, y: GRID }, guides: [] };
    const joined = handle.kind === HandleKind.End ? joinedAt(object, handle.end, to) : null;
    const setup =
      joined ?? adjusted(figure, gesture.picked, moment, handle, snapped.to, isEven, snapped.grid);
    gesture.result = setup && { ...setup, ...(joined && { ids: [joined.id] }) };
    onRefuse(setup ? null : "cannotChange");
    setShown(({ preview }) => ({
      ...IDLE,
      preview: setup?.figure ?? preview,
      guides,
      ...(joined && heldBy(joined.figure, joined.id)),
      ...(setup &&
        handle.kind === HandleKind.Value && {
          numbers: numbersIn(setup.figure, object, handle.index),
        }),
    }));
  };

  const numbersIn = (next: Figure, { id }: FigureObject, index: number) => {
    const same = next.objects[id];
    return same ? numbersAt(wholeOf(same), index, frameAt(next, moment)) : [];
  };

  const joinedAt = (line: FigureObject, end: LineEnd, to: Point) => {
    if (!isLine(line.shape)) return null;
    const target = holderAt(to, line, [line.shape.end, line.shape.start][end]);
    return target && joinEnd(figure, line, end, target);
  };

  const connect = (gesture: Gesture, to: Point) => {
    const [from] = gesture.picked;
    if (from) drawLine(gesture, ObjectKind.Arrow, [from, holderAt(to, from) ?? onGrid(to)]);
  };

  const connectOut = (gesture: Gesture) => {
    const { action } = gesture;
    const [from] = gesture.picked;
    if (action.kind !== GestureKind.Handle || action.handle.kind !== HandleKind.Connect) return;
    const box = frameAt(figure, moment).find(({ object }) => object === from)?.box;
    if (!from || !box) return;
    const { side } = action.handle;
    const edge = cornerOf(side, box);
    const out = { x: edge.x + side.x * ARROW_OUT, y: edge.y + side.y * ARROW_OUT };
    onBegin();
    drawLine(gesture, ObjectKind.Arrow, [
      from,
      firstAlong(edge, side, holders(from))?.object ?? onGrid(onSlide(out)),
    ]);
  };

  const draw = (gesture: Gesture, made: NewObject, to: Point, isEven: boolean) => {
    if (made.kind === ObjectKind.Line || made.kind === ObjectKind.Arrow) {
      const from = holderAt(gesture.start) ?? onGrid(gesture.start);
      drawLine(gesture, made.kind, [from, holderAt(to, from) ?? onGrid(to)]);
      return;
    }
    const sized = shapeBetween(made, gesture.start, to, isEven);
    show(gesture, addObject(figure, sized.made, step, sized.at));
  };

  const drawLine = (
    gesture: Gesture,
    kind: ObjectKind.Line | ObjectKind.Arrow,
    ends: readonly End[],
  ) => {
    const isJoining = ends.some((end) => end instanceof FigureObject);
    const otherwise = isJoining ? "cannotJoin" : "cannotAdd";
    show(gesture, joinObjects(figure, kind, ends, step), otherwise);
  };

  const show = (gesture: Gesture, addition: Addition | null, otherwise: Refusal = "cannotAdd") => {
    onRefuse(addition ? null : otherwise);
    const [made] = addition ? objectsMadeIn(addition) : [];
    gesture.result =
      addition && made ? { figure: addition.figure, ids: [made.id], isNew: true } : null;
    setShown(
      addition && made
        ? { ...IDLE, preview: addition.figure, ...heldBy(addition.figure, made.id) }
        : IDLE,
    );
  };

  const carry = (gesture: Gesture, mode: MoveMode, by: Point) => {
    if (mode === MoveMode.Copy && gesture.base === gesture.from) {
      const text = copyObjects(figure, gesture.picked, moment);
      const copied = pasteObjects(figure, text, step, NOWHERE);
      if (!copied) {
        onRefuse("cannotAdd");
        return;
      }
      gesture.base = copied.figure;
      gesture.picked = objectsMadeIn(copied);
    }
    const { base, picked } = gesture;
    gesture.mover ??= moverFor(base, picked, moment, mode === MoveMode.Alone);
    const { plan, refusal } = gesture.mover;
    const refuse = () => {
      const { reason, together } = refusal(by);
      onRefuse(reason, base === figure ? together : null);
    };
    if (!plan.ok) {
      refuse();
      return;
    }
    const ids = picked.map(({ id }) => id);
    const snapped = snapMove(frameAt(base, moment), ids, plan.moves, by, snapping);
    const drop = dropAt(plan.moves, snapped.by);
    if (!drop) {
      refuse();
      return;
    }
    onRefuse(null);
    gesture.result = {
      figure: drop.figure,
      others: plan.others,
      ...(mode === MoveMode.Copy && { ids }),
    };
    const following = new Set(plan.moves.flatMap(({ moves }) => [...moves]));
    const copies = mode === MoveMode.Copy ? picked : null;
    setShown({
      ...IDLE,
      preview: drop.figure,
      guides: snapped.guides,
      following,
      picked: copies,
    });
  };

  const holders = (...except: readonly (End | undefined)[]) =>
    seenIn(frameAt(figure, moment)).filter(({ object, line }) => !line && !except.includes(object));

  const holderAt = (at: Point, ...except: readonly (End | undefined)[]): FigureObject | null =>
    nearestTo(at, holders(...except), snapping ? JOIN_REACH : 0)?.object ?? null;

  const release = (): Gesture | null => {
    const gesture = held.current;
    if (gesture && !gesture.hasMoved && gesture.from === figure) connectOut(gesture);
    cancel();
    if (gesture?.result && gesture.from === figure) onFinish(gesture.result);
    return gesture;
  };

  return { ...shown, isActive: shown !== IDLE, start, move, release, cancel };
}

function heldBy(figure: Figure, id: number): Pick<Shown, "picked" | "joining"> {
  const line = figure.objects[id];
  if (!line) return { picked: null, joining: [] };
  const ends = isLine(line.shape) ? [line.shape.start, line.shape.end] : [];
  return {
    picked: [line],
    joining: ends.flatMap((end) => (end instanceof FigureObject ? end.id : [])),
  };
}
