import { type FigureObject, ObjectKind } from "@present/figure";

const WORDLESS: readonly ObjectKind[] = [ObjectKind.Icon, ObjectKind.Table];
const ONLY_WORDS: readonly ObjectKind[] = [ObjectKind.Text, ObjectKind.Code];

export function holdsWords({ shape }: FigureObject): boolean {
  return "size" in shape && !WORDLESS.includes(shape.kind);
}

export function isOnlyWords({ shape }: FigureObject): boolean {
  return ONLY_WORDS.includes(shape.kind);
}

export function isWritten(object: FigureObject): boolean {
  return holdsWords(object) || "value" in object.shape;
}
