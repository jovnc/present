import { frameAt } from "../../animation/frame";
import type { FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { overlaps, statementStartingIn } from "../program/blocks";

export function stepForLine(figure: Figure, line: Span, now: number): number {
  const statement = statementStartingIn(figure.program.statements, line);
  const isDefinition = statement?.kind === "def";
  for (const span of statement && !isDefinition ? [line, statement] : [line]) {
    const steps = stepsIn(figure, span);
    if (steps.length > 0) return steps.includes(now) ? now : Math.min(...steps);
  }
  return now;
}

export function objectsMadeOn({ objects }: Figure, line: Span): FigureObject[] {
  return objects.filter(
    ({ made: { call, lines }, shape }) =>
      !("chart" in shape) && [...lines.slice(0, -1), call].some((each) => overlaps(each, line)),
  );
}

function stepsIn(figure: Figure, span: Span): number[] {
  const { objects, stepStarts, stepLengths } = figure;
  const played = objects.flatMap(({ clips }) =>
    clips
      .filter(({ source, callers }) => [source, ...callers].some((each) => overlaps(each, span)))
      .map(({ step }) => step),
  );
  const started = stepStarts.flatMap((lines, index) =>
    lines.some((line) => overlaps(line, span)) ? [index + 1] : [],
  );
  if (played.length > 0 || started.length > 0) return [...played, ...started];

  const made = objectsMadeOn(figure, span);
  if (made.length === 0) return [];
  return [...stepLengths.keys()].filter((step) => {
    const frame = frameAt(figure, { step, seconds: Infinity });
    return made.some(({ id }) => frame[id]?.visible);
  });
}
