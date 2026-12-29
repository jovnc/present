import type { Edit } from "../program/edits";

export function editsBetween(before: string, after: string): Edit[] {
  const [old, now] = [linesOf(before), linesOf(after)];
  const kept = commonLines(old, now);
  const edits: Edit[] = [];
  let [from, line, next] = [0, 0, 0];
  for (const [oldIndex, newIndex] of [...kept, [old.length, now.length] as const]) {
    const removed = old.slice(line, oldIndex).join("");
    const inserted = now.slice(next, newIndex).join("");
    if (removed !== inserted) edits.push(...trimmed(from, removed, inserted));
    from += removed.length + (old[oldIndex]?.length ?? 0);
    [line, next] = [oldIndex + 1, newIndex + 1];
  }
  return edits;
}

function linesOf(text: string): string[] {
  return text.split(/(?<=\n)/);
}

function trimmed(from: number, removed: string, inserted: string): Edit[] {
  const [old, now] = [linesOf(removed), linesOf(inserted)];
  if (old.length === now.length && old.length > 1) {
    let at = from;
    return old.flatMap((line, index) => {
      const start = at;
      at += line.length;
      return line === now[index] ? [] : trimmed(start, line, now[index] ?? "");
    });
  }
  let { start, end } = sharedEnds(removed, inserted);
  while (start > 0 && isInWord(removed, start)) start -= 1;
  while (end > 0 && isInWord(removed, removed.length - end)) end -= 1;
  const insert = inserted.slice(start, inserted.length - end);
  return [{ from: from + start, to: from + removed.length - end, insert }];
}

function isInWord(text: string, at: number): boolean {
  return /[\w.]/.test(text[at - 1] ?? "") && /[\w.]/.test(text[at] ?? "");
}

function sharedEnds(one: ArrayLike<string>, other: ArrayLike<string>) {
  const most = Math.min(one.length, other.length);
  let start = 0;
  while (start < most && one[start] === other[start]) start += 1;
  let end = 0;
  while (end < most - start && one[one.length - 1 - end] === other[other.length - 1 - end])
    end += 1;
  return { start, end };
}

function commonLines(old: string[], now: string[]): (readonly [number, number])[] {
  const { start, end } = sharedEnds(old, now);
  const [oldEnd, nowEnd] = [old.length - end, now.length - end];
  const middle = longestShared(old.slice(start, oldEnd), now.slice(start, nowEnd));
  return [
    ...Array.from({ length: start }, (_, index) => [index, index] as const),
    ...middle.map(([row, column]) => [row + start, column + start] as const),
    ...Array.from({ length: end }, (_, index) => [oldEnd + index, nowEnd + index] as const),
  ];
}

function longestShared(old: string[], now: string[]): (readonly [number, number])[] {
  const lengths = Array.from({ length: old.length + 1 }, () => now.concat("").map(() => 0));
  const at = (row: number, column: number) => lengths[row]?.[column] ?? 0;
  for (let row = old.length - 1; row >= 0; row -= 1) {
    for (let column = now.length - 1; column >= 0; column -= 1) {
      const isSame = old[row] === now[column];
      const longest = isSame
        ? at(row + 1, column + 1) + 1
        : Math.max(at(row + 1, column), at(row, column + 1));
      lengths[row]?.splice(column, 1, longest);
    }
  }
  const common: (readonly [number, number])[] = [];
  let [row, column] = [0, 0];
  while (row < old.length && column < now.length) {
    if (old[row] === now[column]) {
      common.push([row, column]);
      [row, column] = [row + 1, column + 1];
    } else if (at(row + 1, column) >= at(row, column + 1)) row += 1;
    else column += 1;
  }
  return common;
}
