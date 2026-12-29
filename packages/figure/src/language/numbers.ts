import { fail, FigureErrorCode } from "../errors";
import type { ArithmeticOperator, Span } from "../syntax/tree";
import type { Numeric } from "./values";

const LARGEST = 2n ** 1000n;
const LARGEST_POWER = 1000n;
const LARGEST_FIXED = 1e21;
const EXACT_PLACES = 30;
const MOST_PLACES = 100;

export function calculate(
  operator: ArithmeticOperator,
  left: Numeric,
  right: Numeric,
  at: Span,
): Numeric {
  if ((operator === "/" || operator === "//" || operator === "%") && Number(right) === 0) {
    fail(at, { code: FigureErrorCode.DivideByZero });
  }
  const result =
    typeof left === "bigint" && typeof right === "bigint"
      ? WHOLE[operator](left, right, at)
      : DECIMAL[operator](Number(left), Number(right), at);
  const fits =
    typeof result === "bigint" ? result < LARGEST && result > -LARGEST : Number.isFinite(result);
  return fits ? result : fail(at, { code: FigureErrorCode.NumberTooLarge });
}

type Calculations<N> = Record<ArithmeticOperator, (left: N, right: N, at: Span) => Numeric>;

const WHOLE: Calculations<bigint> = {
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => left * right,
  "/": (left, right, at) => exactly(left, at) / exactly(right, at),
  "//": (left, right) => (left - floorRemainder(left, right)) / right,
  "%": floorRemainder,
  "**": (left, right, at) => {
    if (right < 0n) return DECIMAL["**"](exactly(left, at), exactly(right, at), at);
    const grows = left > 1n || left < -1n;
    if (grows && right > LARGEST_POWER) fail(at, { code: FigureErrorCode.NumberTooLarge });
    return left ** right;
  },
};

const DECIMAL: Calculations<number> = {
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => left * right,
  "/": (left, right) => left / right,
  "//": (left, right) => {
    const below = decimalRemainder(left, right) === left % right ? 0 : 1;
    const quotient = (left - (left % right)) / right - below;
    const floor = Math.floor(quotient);
    return (quotient - floor > 0.5 ? floor + 1 : floor) || Math.min(0, left / right);
  },
  "%": decimalRemainder,
  "**": (left, right, at) => {
    if (left === 0 && right < 0) fail(at, { code: FigureErrorCode.DivideByZero });
    const result = left ** right;
    if (!Number.isNaN(result)) return result;
    return fail(at, { code: FigureErrorCode.NotSupported, construct: "**" });
  },
};

function floorRemainder(left: bigint, right: bigint): bigint {
  const remainder = left % right;
  return remainder !== 0n && remainder < 0n !== right < 0n ? remainder + right : remainder;
}

function decimalRemainder(left: number, right: number): number {
  const remainder = left % right;
  if (remainder === 0) return right < 0 ? -0 : 0;
  return remainder < 0 === right < 0 ? remainder : remainder + right;
}

function exactly(value: bigint, at: Span): number {
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : fail(at, { code: FigureErrorCode.NumberTooLarge });
}

export function decimalText(value: number): string {
  if (Object.is(value, -0)) return "-0.0";
  const [digits = "", power = "0"] = value.toExponential().split("e");
  const exponent = Number(power);
  if (exponent < -4 || exponent >= 16) {
    const size = String(Math.abs(exponent)).padStart(2, "0");
    return `${digits}e${exponent < 0 ? "-" : "+"}${size}`;
  }
  return Number.isInteger(value) ? `${value}.0` : String(value);
}

export function toPlaces(value: number, wanted: number, at: Span): string {
  if (Math.abs(value) >= LARGEST_FIXED) fail(at, { code: FigureErrorCode.NumberTooLarge });
  const places = Math.min(wanted, MOST_PLACES);
  const rounded = `${Object.is(value, -0) ? "-" : ""}${value.toFixed(places)}`;
  const more = Math.min(EXACT_PLACES, MOST_PLACES - places);
  const exact = value.toFixed(places + more);
  if (more === 0 || !/^50*$/.test(exact.slice(-more))) return rounded;
  const cut = exact.slice(0, -more).replace(/\.$/, "");
  return /[02468]$/.test(cut) ? cut : rounded;
}
