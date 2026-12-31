import { frameAt } from "../../figure/frame";
import { FigureObject, type Moment } from "../../figure/object";
import { isHidden } from "../../figure/progress";
import type { Figure } from "../../run";
import { itemsOf } from "../../syntax/nodes";
import { isSpan } from "../program/blocks";
import { argumentOf, callAt, statementAt } from "../program/calls";
import { createCutter, type Cutter } from "../program/cut";
import { edited, insertAt } from "../program/edits";
import { besideMaker } from "../program/names";
import { whereMade } from "../program/repeats";
import { isNear } from "./positions";
import { outcomeOf, regroups } from "./score";
import { idsOf } from "./units";

type Objects = ReadonlySet<FigureObject>;

const LISTS = ["values", "labels"];
const AT_THE_END: Moment = { step: Infinity, seconds: Infinity };

export function removeObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
): Figure | null {
  const gone = new Set(picked.flatMap((object) => [object, ...object.parts]));
  const removed = cutObjects(figure, gone, moment);
  if (removed) return removed;

  let now = figure;
  let left = [...Map.groupBy(gone, ({ made }) => made.call.from).values()].map(idsOf);
  while (left.length > 0) {
    const [ids = new Set<number>(), ...others] = left;
    const cut = cutObjects(now, new Set(now.objects.filter(({ id }) => ids.has(id))), moment);
    const next = cut ?? hideObjects(now, ids);
    if (!next) return null;
    const moved = (id: number) => id - [...ids].filter((each) => each < id).length;
    left = cut ? others.map((each) => new Set([...each].map(moved))) : others;
    now = next;
  }
  return now;
}

export function linesJoining({ objects }: Figure, picked: readonly FigureObject[]): FigureObject[] {
  const joined = new Set(picked.flatMap((object) => [object, ...object.parts]));
  return objects.filter((object) => {
    const { shape } = object;
    if (!("start" in shape) || joined.has(object)) return false;
    return [shape.start, shape.end].some((end) => end instanceof FigureObject && joined.has(end));
  });
}

function cutObjects(figure: Figure, gone: Objects, moment: Moment): Figure | null {
  const cutter = createCutter(figure, moment, gone);
  const removed = dropObjects(figure, cutter, gone) ? edited(figure, cutter.edits()) : null;
  if (!removed || !playsAlike(figure, removed, gone)) return null;
  const isAsLong = removed.stepLengths.length === figure.stepLengths.length;
  return staysInPlace(figure, removed, gone, isAsLong ? moment : AT_THE_END) ? removed : null;
}

function dropObjects({ program, objects }: Figure, cutter: Cutter, gone: Objects): boolean {
  const isAllGone = (isMade: (object: FigureObject) => boolean) =>
    objects.filter(isMade).every((object) => gone.has(object));
  return [...gone].every(({ id, made, shape }) => {
    const [line] = made.lines;
    if (line && isAllGone((other) => isSpan(other.made.lines[0], line))) {
      const statement = statementAt(program, line);
      return statement !== null && cutter.dropStatement(statement);
    }
    const call = callAt(program, made.call);
    if (isAllGone((other) => isSpan(other.made.call, made.call))) {
      return call !== null && cutter.drop(call);
    }
    if (!("chart" in shape)) return false;
    const [value, label] = LISTS.map((name) => {
      const list = argumentOf(program, made.call, name, LISTS)?.value;
      return list?.name === "ArrayExpression" ? itemsOf(list)[id - shape.chart.id - 1] : undefined;
    });
    return value !== undefined && cutter.drop(value) && (!label || cutter.drop(label));
  });
}

function hideObjects(figure: Figure, ids: ReadonlySet<number>): Figure | null {
  let now = figure;
  for (const id of ids) {
    const object = now.objects[id];
    if (!object || isHidden(object, object.made)) continue;
    const next = hideObject(now, object, ids);
    if (!next) return null;
    now = next;
  }
  return now;
}

function hideObject(figure: Figure, object: FigureObject, ids: ReadonlySet<number>): Figure | null {
  const { id, made } = object;
  const isWhole = figure.objects.every(
    (other) => ids.has(other.id) || !isSpan(other.made.call, made.call),
  );
  const ways = [
    () => (isWhole ? insertAt(made.call.to, ".hide()") : null),
    () => besideMaker(figure, object, (path) => `${path}.hide()`),
    () => whereMade(figure, object, ids)?.(".hide()"),
  ];
  for (const way of ways) {
    const hidden = edited(figure, [way() ?? []].flat());
    const same = hidden?.objects[id];
    const isRight =
      same &&
      isHidden(same, same.made) &&
      hidden.objects.every(
        ({ id: other, look }) =>
          ids.has(other) || look.hidden === figure.objects[other]?.look.hidden,
      );
    if (isRight) return hidden;
  }
  return null;
}

function playsAlike(before: Figure, after: Figure, gone: Objects): boolean {
  const kept = before.objects.filter((object) => !gone.has(object));
  return (
    actionsOf(kept) === actionsOf(after.objects) &&
    !regroups([before, kept], [after, after.objects])
  );
}

function actionsOf(objects: readonly FigureObject[]): string {
  const used = new Set(
    objects.flatMap(({ made, clips }) => [made.step, ...clips.map(({ step }) => step)]),
  );
  const steps = [...used].toSorted((one, other) => one - other);
  return JSON.stringify(
    objects.map(({ shape, initial, made, clips }) => [
      shape.kind,
      initial.text,
      "labels" in shape && shape.labels,
      steps.indexOf(made.step),
      ...clips.map(({ step, duration, change }) => [
        steps.indexOf(step),
        duration,
        outcomeOf(change),
      ]),
    ]),
  );
}

function staysInPlace(before: Figure, after: Figure, gone: Objects, moment: Moment): boolean {
  const frame = frameAt(after, moment);
  const kept = frameAt(before, moment).filter(({ object }) => !gone.has(object));
  return kept.every(({ object, box }, index) => {
    const isRespaced =
      "chart" in object.shape && object.shape.chart.parts.some((part) => gone.has(part));
    const same = frame[index]?.box;
    return isRespaced || (same && isNear(same.x, box.x, 0.01) && isNear(same.y, box.y, 0.01));
  });
}
