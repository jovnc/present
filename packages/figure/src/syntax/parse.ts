import { parser } from "@lezer/python";

import { fail, FigureErrorCode } from "../errors";
import { childrenOf } from "./nodes";
import { explainBreak } from "./slips";
import { readStatements } from "./statements";
import type { Program } from "./tree";

export function parseProgram(written: string): Program {
  const source = written.replaceAll(/\r\n?/g, "\n");
  const tree = parser.parse(source);
  tree.iterate({
    enter: ({ type, name, from, to }) => {
      if (type.isError) explainBreak(source, from);
      if (name === "VariableName" && /[“”‘’]/.test(source.slice(from, to))) {
        fail({ from, to }, { code: FigureErrorCode.CurlyQuotes });
      }
    },
  });
  return { source, statements: readStatements({ source }, childrenOf(tree.topNode)), tree };
}
