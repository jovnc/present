import type { FigureObject, Moment } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { isSpan, isWithin } from "../program/blocks";
import { edited, endOfLine } from "../program/edits";
import { movesPagesAlike } from "../program/pages";
import { coversAnew } from "../slide/moving/covers";
import { isNear } from "../slide/moving/positions";
import { areAlike, regroups, rolesOf } from "../slide/moving/score";

type Swap = { first: Span; second: Span; step: number };

const COMMENTS_ABOVE = /(?:^[ \t]*#.*\n)+(?![^])/m;

export function moveStep(figure: Figure, from: number, to: number): Figure | null {
  const by = Math.sign(to - from);
  let moved: Figure | null = figure;
  for (let step = from; moved && step !== to; step += by) {
    moved = swapSteps(moved, Math.min(step, step + by));
  }
  return moved;
}

function swapSteps(figure: Figure, step: number): Figure | null {
  const { program, stepStarts, objects } = figure;
  const { source, statements } = program;
  const startOf = (index: number) =>
    statements.findIndex((statement) => isSpan(statement, stepStarts[index - 1]?.[0]));
  const middle = startOf(step + 1);
  const start = statements[middle];
  if (!start) return null;
  const [following] = stepStarts[step + 1] ?? [];
  const next = statements.findIndex((statement) => following && isWithin(following, statement));

  const spanOf = (from: number, to: number): Span => {
    const [opening, closing] = [statements[from] ?? start, statements[to - 1]];
    const [above = ""] = COMMENTS_ABOVE.exec(source.slice(0, opening.from)) ?? [];
    const span = { from: opening.from - above.length, to: opening.from - above.length };
    if (from === to || !closing) return span;
    const length = source.slice(closing.from, closing.to).trimEnd().length;
    return { ...span, to: endOfLine(source, closing.from + length) };
  };
  const second = spanOf(middle, next < 0 ? statements.length : next);

  const playing = objects.flatMap(({ clips }) => clips.filter((clip) => clip.step === 0));
  const firstPlaying = statements.findIndex((statement) =>
    playing.some(({ source: at }) => isWithin(at, statement)),
  );
  const openings =
    step === 0
      ? Array.from({ length: (firstPlaying < 0 ? middle : firstPlaying) + 1 }, (_, index) => index)
      : [startOf(step)].filter((index) => index >= 0 && index < middle);
  for (const opening of openings.toReversed()) {
    const swap = { first: spanOf(opening, middle), second, step };
    const swapped = edited(figure, [
      { from: swap.first.from, to: second.to, insert: writeSwapped(source, swap, start) },
    ]);
    if (swapped && isSwapped(figure, swapped, swap)) return swapped;
  }
  return null;
}

function writeSwapped(source: string, { first, second, step }: Swap, start: Span): string {
  const [one, other] = [first, second].map(({ from, to }) => source.slice(from, to));
  const between = source.slice(first.to, second.from) || "\n\n";
  if (step > 0) return `${other}${between}${one}`;
  const line = endOfLine(source, start.to);
  const rest = source.slice(second.from, start.from) + source.slice(line + 1, second.to);
  const starting = [source.slice(start.from, line), one].filter(Boolean).join("\n");
  return [rest, starting].filter(Boolean).join(between);
}

function isSwapped(before: Figure, after: Figure, { first, second, step }: Swap): boolean {
  const swapped = (at: number) => (at === step ? step + 1 : at === step + 1 ? step : at);
  const rankOf = ({ made: { lines, call } }: FigureObject) => {
    const line = lines[0] ?? call;
    if (line.from < first.from) return 0;
    if (isWithin(line, second)) return 1;
    return isWithin(line, first) ? 2 : 3;
  };
  const expected = before.objects.toSorted((one, other) => rankOf(one) - rankOf(other));
  const twins = before.objects.flatMap((each) => after.objects[expected.indexOf(each)] ?? []);
  const madeIn = (object: FigureObject) =>
    [1, 2].includes(rankOf(object)) ? swapped(object.made.step) : object.made.step;
  return (
    before.stepLengths.length === after.stepLengths.length &&
    movesPagesAlike(
      before.pageMoves.map((moves, index) => before.pageMoves[swapped(index)] ?? moves),
      after.pageMoves,
    ) &&
    before.stepLengths.every((length, index) =>
      isNear(length, after.stepLengths[swapped(index)] ?? Number.NaN),
    ) &&
    areAlike(
      rolesOf(expected, { momentOf: (moment) => timeOf(moment, swapped), madeIn }),
      rolesOf(after.objects, { momentOf: (moment) => timeOf(moment) }),
    ) &&
    !regroups([before, expected], [after, after.objects]) &&
    !coversAnew(after, twins)
  );
}

function timeOf(
  { step, seconds }: Moment,
  stepOf: (step: number) => number = (at) => at,
): readonly [step: number, seconds: string] {
  return [stepOf(step), seconds.toFixed(3)];
}
