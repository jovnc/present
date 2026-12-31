import { parser } from "@lezer/python";

import { fail, FigureErrorCode } from "../errors";
import { childrenOf, type Reading } from "./nodes";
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
  const reading: Reading = { source, numbers: [] };
  return { ...reading, statements: readStatements(reading, childrenOf(tree.topNode)), tree };
}
