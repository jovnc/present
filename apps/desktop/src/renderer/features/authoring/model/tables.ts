import { type FigureObject, LineKind, ObjectKind, wholeOf } from "@present/figure";

type Place = { kind: LineKind; index: number; count: number };

export function placesInTable(
  object: FigureObject,
): { table: FigureObject; places: readonly Place[] } | null {
  const table = wholeOf(object);
  if (table.shape.kind !== ObjectKind.Table) return null;
  const { rows, columns } = table.shape;
  const cell = table === object ? rows * columns - 1 : table.parts.indexOf(object);
  return {
    table,
    places: [
      { kind: LineKind.Rows, index: Math.floor(cell / columns), count: rows },
      { kind: LineKind.Columns, index: cell % columns, count: columns },
    ],
  };
}
