import type { ParamType } from "./language/signature";
import type { ValueKind } from "./language/values";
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
  NameUnknown = "nameUnknown",
  NameBeforeValue = "nameBeforeValue",
  NotCallable = "notCallable",
  NotCalled = "notCalled",
  MemberUnknown = "memberUnknown",
  MemberSet = "memberSet",
  ArgumentUnknown = "argumentUnknown",
  ArgumentTwice = "argumentTwice",
  ArgumentMissing = "argumentMissing",
  ArgumentWrong = "argumentWrong",
  ArgumentsTooMany = "argumentsTooMany",
  ArgumentUnnamed = "argumentUnnamed",
  CannotCombine = "cannotCombine",
  CannotCompare = "cannotCompare",
  NotIterable = "notIterable",
  NotIndexable = "notIndexable",
  NotChangeable = "notChangeable",
  IndexNotWhole = "indexNotWhole",
  IndexOutside = "indexOutside",
  KeyMissing = "keyMissing",
  KeyNotAllowed = "keyNotAllowed",
  ItemMissing = "itemMissing",
  LineOutside = "lineOutside",
  UnpackMismatch = "unpackMismatch",
  NothingToPick = "nothingToPick",
  NotANumber = "notANumber",
  NumberTooLarge = "numberTooLarge",
  DivideByZero = "divideByZero",
  CountByZero = "countByZero",
  NoTextForm = "noTextForm",
  ChangedWhileLooping = "changedWhileLooping",
  RunsTooLong = "runsTooLong",
  CallsTooDeep = "callsTooDeep",
  TooManyObjects = "tooManyObjects",
  StepTooLong = "stepTooLong",
  OnlyTogether = "onlyTogether",
  NotInsideTogether = "notInsideTogether",
  SetLater = "setLater",
  SwapBars = "swapBars",
  MovesWithOthers = "movesWithOthers",
  PageNotShowing = "pageNotShowing",
  PageComesLater = "pageComesLater",
  SecondPageChange = "secondPageChange",
  SecondCameraMove = "secondCameraMove",
}

type Details = {
  [FigureErrorCode.NotSupported]: { construct: string };
  [FigureErrorCode.NameUnknown]: { name: string };
  [FigureErrorCode.NameBeforeValue]: { name: string };
  [FigureErrorCode.MemberUnknown]: { name: string; kind: ValueKind };
  [FigureErrorCode.MemberSet]: { name: string };
  [FigureErrorCode.ArgumentUnknown]: { call: string; name: string; allowed: string[] };
  [FigureErrorCode.ArgumentTwice]: { call: string; name: string };
  [FigureErrorCode.ArgumentMissing]: { call: string; name: string; needs: ParamType };
  [FigureErrorCode.ArgumentWrong]: { call: string; name: string; needs: ParamType };
  [FigureErrorCode.ArgumentsTooMany]: { call: string; most: number };
  [FigureErrorCode.ArgumentUnnamed]: { call: string; name: string };
  [FigureErrorCode.CannotCombine]: { left: ValueKind; right: ValueKind };
  [FigureErrorCode.CannotCompare]: { left: ValueKind; right: ValueKind };
  [FigureErrorCode.NotIterable]: { kind: ValueKind };
  [FigureErrorCode.NotIndexable]: { kind: ValueKind };
  [FigureErrorCode.NotChangeable]: { kind: ValueKind };
  [FigureErrorCode.IndexOutside]: { index: number; count: number };
  [FigureErrorCode.LineOutside]: { line: number; count: number };
  [FigureErrorCode.KeyMissing]: { key: string };
  [FigureErrorCode.KeyNotAllowed]: { kind: ValueKind };
  [FigureErrorCode.UnpackMismatch]: { names: number; values: number };
  [FigureErrorCode.NotANumber]: { text: string };
  [FigureErrorCode.NoTextForm]: { kind: ValueKind };
  [FigureErrorCode.TooManyObjects]: { most: number };
  [FigureErrorCode.StepTooLong]: { minutes: number };
  [FigureErrorCode.NotInsideTogether]: { call: string };
  [FigureErrorCode.PageNotShowing]: { page: string };
  [FigureErrorCode.PageComesLater]: { page: string; verb: string };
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
