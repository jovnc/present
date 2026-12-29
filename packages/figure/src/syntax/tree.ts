import type { Tree } from "@lezer/common";

export type Span = { from: number; to: number };

export const ARITHMETIC = ["+", "-", "*", "/", "//", "%", "**"] as const;
export const COMPARISONS = [
  "==",
  "!=",
  "<",
  "<=",
  ">",
  ">=",
  "in",
  "not in",
  "is",
  "is not",
] as const;

export type ArithmeticOperator = (typeof ARITHMETIC)[number];
export type ComparisonOperator = (typeof COMPARISONS)[number];

export type NumberLiteral = Span & { kind: "number"; value: bigint | number };

export type TextPart = string | { value: Expression; quoted: boolean; decimals: number | null };

export type Entry = { key: Expression; value: Expression };

export type Clause =
  | { kind: "for"; target: Target; items: Expression }
  | { kind: "if"; test: Expression };

export type Param = { name: string; fallback: Expression | null };

export type Expression =
  | NumberLiteral
  | (Span &
      (
        | { kind: "text"; parts: TextPart[] }
        | { kind: "constant"; value: boolean | null }
        | { kind: "name"; name: string }
        | { kind: "list" | "tuple"; items: Expression[] }
        | { kind: "dict"; entries: Entry[] }
        | { kind: "comprehension"; lazy: boolean; item: Expression; clauses: Clause[] }
        | { kind: "dictComprehension"; entry: Entry; clauses: Clause[] }
        | { kind: "negative" | "positive" | "not"; operand: Expression }
        | {
            kind: "arithmetic";
            operator: ArithmeticOperator;
            left: Expression;
            right: Expression;
          }
        | {
            kind: "comparison";
            first: Expression;
            rest: { operator: ComparisonOperator; operand: Expression }[];
          }
        | { kind: "and" | "or"; left: Expression; right: Expression }
        | { kind: "choice"; test: Expression; chosen: Expression; otherwise: Expression }
        | { kind: "member"; owner: Expression; name: string; nameAt: Span }
        | { kind: "index"; owner: Expression; index: Expression }
        | { kind: "slice"; owner: Expression; bounds: (Expression | null)[] }
        | {
            kind: "call";
            callee: Expression;
            positional: Expression[];
            named: { name: string; value: Expression }[];
          }
        | { kind: "lambda"; params: Param[]; body: Expression }
      ));

export type Target =
  | Extract<Expression, { kind: "name" | "index" }>
  | (Span & { kind: "unpack"; targets: Target[] });

export type Statement = Span &
  (
    | { kind: "assign"; targets: Target[]; value: Expression }
    | { kind: "update"; target: Target; operator: ArithmeticOperator; value: Expression }
    | { kind: "expression"; expression: Expression }
    | { kind: "for"; target: Target; items: Expression; body: Statement[]; otherwise: Statement[] }
    | { kind: "while" | "if"; test: Expression; body: Statement[]; otherwise: Statement[] }
    | { kind: "with"; context: Expression; body: Statement[] }
    | { kind: "def"; name: string; params: Param[]; body: Statement[]; locals: Set<string> }
    | { kind: "return"; value: Expression | null }
    | { kind: "break" | "continue" | "pass" }
  );

export type Program = {
  source: string;
  statements: Statement[];
  numbers: NumberLiteral[];
  tree: Tree;
};
