import {
  type Box,
  copyObjects,
  dropAt,
  type Figure,
  type FigureObject,
  frameAt,
  joinEnd,
  type Moment,
  type MovePlan,
  MoveRefusal,
  objectsMadeIn,
  pasteObjects,
  planMoves,
  type Point,
  wholeOf,
} from "@present/figure";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/use-settings";

import { seenIn } from "../model/selection";
import type { Result } from "../model/use-actions";
import { edgeAt, type Label, numbersAt } from "./chart-knobs";
import { type Guide, snapMove } from "./guides";
import { adjusted, type Handle, HandleKind } from "./handles";
import { boxesTouch, boxFrom, onSlide } from "./places";

export enum GestureKind {
  Move = "move",
  Handle = "handle",
  Area = "area",
}

export enum MoveMode {
  Together = "together",
  Alone = "alone",
  Copy = "copy",
}

type GestureAction =
  | { kind: GestureKind.Move; mode: MoveMode }
  | { kind: GestureKind.Handle; handle: Handle }
  | { kind: GestureKind.Area };

type Gesture = {
  action: GestureAction;
  from: Figure;
  base: Figure;
  picked: readonly FigureObject[];
  start: Point;
  hasMoved: boolean;
  plan: MovePlan | null;
  result: Result | null;
};

type GesturesOptions = {
  figure: Figure;
  moment: Moment;
  onBegin: () => void;
  onRefuse: (text: string | null) => void;
  onArea: (touched: readonly FigureObject[]) => void;
  onFinish: (result: Result) => void;
};

type Shown = {
  preview: Figure | null;
  guides: readonly Guide[];
  area: Box | null;
  following: ReadonlySet<number>;
  joining: number | null;
  numbers: readonly Label[];
  copies: readonly FigureObject[] | null;
};

const CLICK_DISTANCE = 0.4;
const NOWHERE = { x: 0, y: 0 };
const IDLE: Shown = {
  preview: null,
  guides: [],
  area: null,
  following: new Set(),
  joining: null,
  numbers: [],
  copies: null,
};

export function useGestures({ figure, moment: shownAt, ...options }: GesturesOptions) {
  const { onBegin, onRefuse, onArea, onFinish } = options;
  const { step } = shownAt;
  const t = useTranslations("Authoring.notices");
  const { snapping } = useSettings();
  const [shown, setShown] = useState(IDLE);
  const held = useRef<Gesture | null>(null);
  const moment = { step, seconds: Infinity };

  const start = (action: GestureAction, at: Point, picked: readonly FigureObject[] = []) => {
    const fresh = { hasMoved: false, plan: null, result: null };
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
    gesture.hasMoved ||= Math.hypot(by.x, by.y) > CLICK_DISTANCE;
    if (!gesture.hasMoved) return;
    if (!hasMoved && action.kind !== GestureKind.Area) onBegin();
    if (action.kind === GestureKind.Area) sweep(boxFrom(gesture.start, at));
    else if (action.kind === GestureKind.Handle)
      adjust(gesture, action.handle, onSlide(at), isEven);
    else {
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
    const [object] = gesture.picked;
    if (!object) return;
    const chart = frameAt(figure, moment)[wholeOf(object).id];
    if (handle.kind === HandleKind.Value && chart) {
      handle.edge = edgeAt(chart, handle.index, to, handle.edge);
    }
    const setup = adjusted(figure, gesture.picked, moment, handle, to, isEven);
    const target = handle.kind === HandleKind.End ? holderAt(object, to) : null;
    const joined =
      target && handle.kind === HandleKind.End && joinEnd(figure, object, handle.end, target);
    gesture.result = joined ? { figure: joined.figure, ids: [joined.id] } : setup;
    onRefuse(gesture.result ? null : t("cannotChange"));
    const joining = joined ? target.id : null;
    const numbers =
      setup && handle.kind === HandleKind.Value
        ? numbersIn(setup.figure, object, handle.index)
        : [];
    setShown(({ preview }) => ({ ...IDLE, preview: setup?.figure ?? preview, joining, numbers }));
  };

  const numbersIn = (next: Figure, { id }: FigureObject, index: number) => {
    const same = next.objects[id];
    return same ? numbersAt(wholeOf(same), index, frameAt(next, moment)) : [];
  };

  const carry = (gesture: Gesture, mode: MoveMode, by: Point) => {
    if (mode === MoveMode.Copy && gesture.base === gesture.from) {
      const text = copyObjects(figure, gesture.picked, moment);
      const copied = pasteObjects(figure, text, step, NOWHERE);
      if (!copied) {
        onRefuse(t("cannotAdd"));
        return;
      }
      gesture.base = copied.figure;
      gesture.picked = objectsMadeIn(copied);
    }
    const { base, picked } = gesture;
    gesture.plan ??= planMoves(base, picked, moment, mode === MoveMode.Alone);
    const { plan } = gesture;
    if (!plan.ok) {
      onRefuse(t(plan.reason));
      return;
    }
    const ids = picked.map(({ id }) => id);
    const snapped = snapMove(frameAt(base, moment), ids, plan.moves, by, snapping);
    const drop = dropAt(plan.moves, snapped.by);
    onRefuse(drop ? null : t(MoveRefusal.ChangesMore));
    if (!drop) return;
    gesture.result = {
      figure: drop.figure,
      others: plan.others,
      ...(mode === MoveMode.Copy && { ids }),
    };
    const following = new Set(plan.moves.flatMap(({ moves }) => [...moves]));
    const copies = mode === MoveMode.Copy ? picked : null;
    setShown({ ...IDLE, preview: drop.figure, guides: snapped.guides, following, copies });
  };

  const holderAt = (line: FigureObject, { x, y }: Point): FigureObject | null => {
    const spot = { x, y, width: 0, height: 0 };
    const holding = seenIn(frameAt(figure, moment)).filter(
      ({ object, box, line: curve }) => object !== line && !curve && boxesTouch(spot, box),
    );
    return holding.at(-1)?.object ?? null;
  };

  const release = (): boolean => {
    const gesture = held.current;
    cancel();
    if (gesture?.result && gesture.from === figure) onFinish(gesture.result);
    return gesture?.hasMoved ?? false;
  };

  return { ...shown, isActive: shown !== IDLE, start, move, release, cancel };
}
