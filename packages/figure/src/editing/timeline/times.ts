import { animationNamed, TIMING } from "../../language/animations";
import type { Program, Span } from "../../syntax/tree";
import { isSpan } from "../program/blocks";
import { type Argument, argumentsOf, callAt } from "../program/calls";
import { type Edit, writeNumber } from "../program/edits";
import { isNear } from "../slide/moving/positions";
import type { Play } from "./plays";

export const SAME_TIME = 0.001;
export const CLOSE_TIME = 0.02;
const USUAL = { duration: TIMING.duration.default, delay: TIMING.delay.default };

export function timesFor(program: Program, play: Play, delay: number): Edit[] | null {
  if (play.duration < 0 || delay < -SAME_TIME) return null;
  const given = settingsOf(program, play);
  const written = new Map([...given].map(([name, each]) => [name, textOf(program, each)]));
  let isKept = true;
  for (const [name, wanted] of [["duration", play.duration] as const, ["delay", delay] as const]) {
    const argument = given.get(name);
    const now = argument ? numberIn(program, argument) : USUAL[name];
    if (now === null) return null;
    if (isNear(now, wanted, SAME_TIME)) continue;
    isKept = false;
    if (argument?.name === null) written.set(name, writeNumber(wanted));
    else if (isNear(wanted, USUAL[name], SAME_TIME)) written.delete(name);
    else written.set(name, `${name}=${writeNumber(wanted)}`);
  }
  if (isKept) return [];
  const all = [...given.values()];
  const from = all[0]?.from ?? play.source.to - 1;
  return [{ from, to: all.at(-1)?.to ?? from, insert: [...written.values()].join(", ") }];
}

export function delayOf(program: Program, play: Play): number | null {
  const given = settingsOf(program, play).get("delay");
  return given ? numberIn(program, given) : USUAL.delay;
}

export function settingsOf(program: Program, { name, source }: Play): Map<string, Argument> {
  const call = callAt(program, source);
  const order = Object.keys(animationNamed(name).takes);
  const given = call ? argumentsOf(program, call) : [];
  return new Map(given.map((each, index) => [each.name ?? order[index] ?? "", each]));
}

export function numberIn({ numbers }: Program, { value }: Argument): number | null {
  const literal = numbers.find((number) => isSpan(number, value));
  return literal ? Number(literal.value) : null;
}

function textOf({ source }: Program, { from, to }: Span): string {
  return source.slice(from, to);
}
