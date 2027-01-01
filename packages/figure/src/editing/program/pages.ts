import type { PageMoves } from "../../language/pages";

const PLACES_IN_CODE = ["source", "callers", "made"];

export const NO_PAGE_MOVES: PageMoves = { entering: null, camera: null };

export function movesPagesAlike(one: readonly PageMoves[], other: readonly PageMoves[]): boolean {
  return written(one) === written(other);
}

function written(moves: readonly PageMoves[]): string {
  return JSON.stringify(moves, (key, value: unknown) =>
    PLACES_IN_CODE.includes(key) ? undefined : value,
  );
}
