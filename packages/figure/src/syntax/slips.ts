import { fail, FigureErrorCode } from "../errors";

const TOKEN =
  /#.*|("""|''')(?:\\[^]|(?!\1)[^])*(\1|$)|(["'])(?:\\[^]|(?!\3)[^\\\n])*(\3|)|[([{}\]):]/g;
const CLOSED_BY: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const NEEDS_COLON = /^\s*(for|while|if|elif|else|with|def)\b/;

export function explainBreak(source: string, at: number): never {
  const start = source.lastIndexOf("\n", at - 1) + 1;
  let code = /^.*/.exec(source.slice(start))?.[0] ?? "";
  let hasColon = false;
  const open: { from: number; to: number; closing: string }[] = [];
  for (const { index: from, 0: token, 2: tripleEnd, 4: end } of source.matchAll(TOKEN)) {
    const to = from + token.length;
    if (tripleEnd === "" || end === "") fail({ from, to }, { code: FigureErrorCode.MissingQuote });
    if (from >= start && from < start + code.length) {
      if (token.startsWith("#")) code = source.slice(start, from);
      hasColon ||= token === ":" && open.length === 0;
    }
    const closing = CLOSED_BY[token];
    if (closing) open.push({ from, to, closing });
    else if (token === open.at(-1)?.closing) open.pop();
    else if (/^[)\]}]$/.test(token)) break;
  }
  const unclosed = open.at(-1);
  if (unclosed) fail(unclosed, { code: FigureErrorCode.MissingBracket });

  code = code.trimEnd();
  if (NEEDS_COLON.test(code) && !hasColon && !code.endsWith(":")) {
    const to = start + code.length;
    fail({ from: Math.max(start, to - 1), to }, { code: FigureErrorCode.MissingColon });
  }
  const header = /:\s*(#.*)?\n\s*$/.exec(source.slice(0, at));
  if (header) {
    fail({ from: header.index, to: header.index + 1 }, { code: FigureErrorCode.MissingInside });
  }
  const indent = at === start ? (/^[ \t]+(?=\S)/.exec(code)?.[0].length ?? 0) : 0;
  if (indent > 0) {
    fail({ from: start + indent, to: start + code.length }, { code: FigureErrorCode.Indentation });
  }
  const word = /^\S+/.exec(source.slice(at))?.[0];
  const to = word ? at + word.length : source.slice(0, at).trimEnd().length;
  return fail({ from: word ? at : Math.max(0, to - 1), to }, { code: FigureErrorCode.Unfinished });
}
