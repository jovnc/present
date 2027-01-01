import type { Program, Span } from "../../syntax/tree";
import { isWithin } from "../program/blocks";
import { applyEdits, type Edit, indented, writeNumber } from "../program/edits";
import { isNear } from "../slide/moving/positions";
import { extentOf, isQuiet, type LineUp, type Part } from "./line-up";
import { SAME_TIME, timesFor } from "./times";

const INDENT = "    ";

export function writeLineUp(
  lineUp: LineUp,
  parts: readonly Part[],
  isSorted: boolean,
): Edit | null {
  const { program, units, start, end, rest, span } = lineUp;
  const ordered = isSorted
    ? parts.toSorted((one, other) => one.start - other.start || one.place - other.place)
    : parts;
  const headed = units.flatMap(({ parts: own, comments }) => {
    const { place } = own.find((part) => parts.includes(part)) ?? own[0] ?? {};
    return comments ? { place, comments } : [];
  });
  const written: string[] = [];
  let now = start;
  for (const cluster of clustersOf(ordered)) {
    const unit = units.find((each) => isSame(each.parts, cluster));
    const [begins, ends] = extentOf(cluster) ?? [cluster[0]?.start ?? now, now];
    if (unit && isNear(begins - now, unit.gap, SAME_TIME)) {
      written.push(textOf(program, [...unit.pauses, unit.lines]));
      now = Math.max(begins, ends);
      continue;
    }
    const comments = headed.filter(({ place }) => cluster.some((part) => part.place === place));
    written.push(...comments.map((each) => textOf(program, [each.comments])));
    const text = cluster.every(isQuiet)
      ? textOf(
          program,
          cluster.flatMap(({ lines }) => lines),
        )
      : (inTurn(program, cluster, now) ?? together(program, cluster, now));
    if (text === null) return null;
    written.push(text);
    now = ends;
  }
  const left = end + rest.seconds - now;
  if (isNear(now, end, SAME_TIME))
    written.push(...rest.pauses.map((each) => textOf(program, [each])));
  else if (rest.seconds > 0 && left > SAME_TIME) written.push(waiting(left));
  const indent = indentOf(program.source.slice(span.from, span.to));
  return { ...span, insert: indented(written.join("\n"), indent) };
}

function inTurn(program: Program, cluster: readonly Part[], now: number): string | null {
  const [part, ...others] = cluster;
  if (!part || others.length > 0 || part.blockStart !== null) return null;
  if (!part.isFree) {
    const gap = part.start - now;
    if (gap < -SAME_TIME) return null;
    return `${gap > SAME_TIME ? `${waiting(gap)}\n` : ""}${textOf(program, part.lines)}`;
  }
  const starts = [now, ...part.turns.map(({ end }) => end)];
  return retimed(program, part, (index) => starts[index] ?? now);
}

function together(program: Program, cluster: readonly Part[], now: number): string | null {
  const fixed = cluster.filter((part) => !part.isFree && !isQuiet(part));
  const starts = fixed.map(({ blockStart }) => blockStart ?? Number.NaN);
  const start = Math.min(...starts, extentOf(cluster)?.[0] ?? now);
  if (start < now - SAME_TIME || !starts.every((each) => isNear(each, start, SAME_TIME)))
    return null;
  const texts: string[] = [];
  for (const part of cluster.toSorted((one, other) => one.place - other.place)) {
    const text = part.isFree ? retimed(program, part, () => start) : textOf(program, part.lines);
    if (text === null) return null;
    texts.push(text);
  }
  const text = texts.join("\n");
  const body = text.trimStart();
  const space = text.slice(0, text.length - body.length);
  const pause = start - now > SAME_TIME ? `${waiting(start - now)}\n` : "";
  return `${space}${pause}with together:\n${indented(body, INDENT)}`;
}

function retimed(
  program: Program,
  { lines, turns }: Part,
  startBefore: (index: number) => number,
): string | null {
  const edits: Edit[] = [];
  for (const [index, turn] of turns.entries()) {
    const times = timesFor(program, turn, turn.start - startBefore(index));
    if (!times) return null;
    edits.push(...times);
  }
  return textOf(program, lines, edits);
}

function clustersOf(parts: readonly Part[]): Part[][] {
  const clusters: Part[][] = [];
  let end = -Infinity;
  for (const [index, part] of parts.entries()) {
    const isApart = parts
      .slice(index)
      .every((each) => isQuiet(each) || each.start >= end - SAME_TIME);
    if (isApart) clusters.push([part]);
    else clusters.at(-1)?.push(part);
    if (!isQuiet(part)) end = Math.max(end, part.end);
  }
  return clusters;
}

function textOf({ source }: Program, lines: readonly Span[], edits: readonly Edit[] = []): string {
  return lines
    .map((span) => {
      const own = edits.filter((edit) => isWithin(edit, span));
      const text = applyEdits(
        source.slice(span.from, span.to),
        own.map(({ from, to, insert }) => ({ from: from - span.from, to: to - span.from, insert })),
      );
      return text.replaceAll(new RegExp(`^${indentOf(text)}`, "gm"), "");
    })
    .join("\n");
}

function indentOf(text: string): string {
  return /^[ \t]*(?=\S)/m.exec(text)?.[0] ?? "";
}

function isSame(one: readonly Part[], other: readonly Part[]): boolean {
  return one.length === other.length && one.every((part, index) => part === other[index]);
}

function waiting(seconds: number): string {
  return `wait(${writeNumber(seconds)})`;
}
