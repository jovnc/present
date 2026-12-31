import { fail, FigureErrorCode } from "../errors";
import { FigureObject } from "../objects/object";
import type { Span } from "../syntax/tree";
import { keyOf } from "./compare";
import { quotedFor } from "./display";
import { objectMember } from "./members";
import { methodOf } from "./methods";
import { bulkCost, type Run } from "./run";
import { positionIn, wholeIndex } from "./series";
import { Dict, kindOf, like, Range, sequenceOf, type Value } from "./values";

export function memberOf(owner: Value, name: string, at: Span, run: Run): Value {
  const member = methodOf(owner, name, run) ?? objectMember(owner, name, at, run);
  if (member !== null) return member;
  return fail(at, { code: FigureErrorCode.MemberUnknown, name, kind: kindOf(owner) });
}

export function itemAt(owner: Value, index: Value, at: Span, run: Run): Value {
  if (owner instanceof Dict) {
    const entry = owner.entries.get(keyOf(index, run, at));
    if (entry) return entry.value;
    return fail(at, { code: FigureErrorCode.KeyMissing, key: quotedFor(index, run, at) });
  }
  if (owner instanceof Range) {
    return owner.start + positionIn(owner.length, index, at) * owner.step;
  }
  const items = sequence(owner, at, run);
  return items[Number(positionIn(BigInt(items.length), index, at))] ?? null;
}

export function setItem(owner: Value, index: Value, value: Value, run: Run, at: Span) {
  if (owner instanceof Dict) {
    const key = keyOf(index, run, at);
    owner.entries.set(key, { key: owner.entries.get(key)?.key ?? index, value });
    return;
  }
  if (owner instanceof FigureObject) fail(at, { code: FigureErrorCode.SwapBars });
  if (!Array.isArray(owner)) {
    fail(at, { code: FigureErrorCode.NotChangeable, kind: kindOf(owner) });
  }
  owner[Number(positionIn(BigInt(owner.length), index, at))] = value;
}

export function sliceOf(owner: Value, bounds: Value[], at: Span, run: Run): Value {
  const items = sequence(owner, at, run);
  const [start = null, stop = null, stride = null] = bounds.map((bound) =>
    bound === null ? null : Number(wholeIndex(bound, at)),
  );
  const step = stride ?? 1;
  if (step === 0) fail(at, { code: FigureErrorCode.CountByZero });
  const { length } = items;
  const [lowest, highest] = step > 0 ? [0, length] : [-1, length - 1];
  const clamp = (bound: number) =>
    Math.min(highest, Math.max(lowest, bound < 0 ? bound + length : bound));
  const from = start === null ? (step > 0 ? lowest : highest) : clamp(start);
  const to = stop === null ? (step > 0 ? highest : lowest) : clamp(stop);

  const indexes: number[] = [];
  for (let index = from; step > 0 ? index < to : index > to; index += step) indexes.push(index);
  run.spend(at, indexes.length);
  return like(
    owner,
    indexes.map((index) => items[index] ?? null),
  );
}

function sequence(owner: Value, at: Span, run: Run): readonly Value[] {
  if (typeof owner === "string") run.spend(at, bulkCost(owner.length));
  const items = sequenceOf(owner);
  return items ?? fail(at, { code: FigureErrorCode.NotIndexable, kind: kindOf(owner) });
}
