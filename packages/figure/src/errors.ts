import type { Span } from "./syntax/tree";

export enum FigureErrorCode {
  Unfinished = "unfinished",
  MissingColon = "missingColon",
  MissingInside = "missingInside",
  MissingBracket = "missingBracket",
  MissingQuote = "missingQuote",
  CurlyQuotes = "curlyQuotes",
  Indentation = "indentation",
  NotSupported = "notSupported",
  NotValidHere = "notValidHere",
  MemberSet = "memberSet",
  NumberTooLarge = "numberTooLarge",
}

type Details = {
  [FigureErrorCode.NotSupported]: { construct: string };
  [FigureErrorCode.MemberSet]: { name: string };
};

type ErrorDetail = {
  [Code in FigureErrorCode]: { code: Code } & (Code extends keyof Details
    ? Details[Code]
    : unknown);
}[FigureErrorCode];

export type FigureError = Span & ErrorDetail;

export class Failure extends Error {
  constructor(readonly error: FigureError) {
    super(error.code);
  }
}

export function fail({ from, to }: Span, detail: ErrorDetail): never {
  throw new Failure({ ...detail, from, to });
}
