import {
  type Completion,
  type CompletionSource,
  insertBracket,
  insertCompletionText,
  pickedCompletion,
} from "@codemirror/autocomplete";
import type { EditorView } from "@codemirror/view";
import {
  type Figure,
  type Signature,
  type Suggestion,
  SuggestionGroup,
  suggestionsAt,
} from "@present/figure";

export type SuggestionText = {
  group: (group: SuggestionGroup) => string;
  about: (suggestion: Suggestion) => string | undefined;
  holds: (suggestion: Suggestion) => string | undefined;
};

const GROUPS = Object.values(SuggestionGroup);
const NEEDS_NOTHING = "()";
const QUOTED = ["text", "words", "icon", "image", "page"];
const MOST_BOOST = 99;
const WORD = /^\w*/;
const ICON = /^[\w-]*/;

export function needsNothing({ detail }: Completion): boolean {
  return detail === NEEDS_NOTHING;
}

export function completionsFor(figure: () => Figure, text: SuggestionText): CompletionSource {
  return ({ state, pos, explicit }) => {
    const found = suggestionsAt(state.doc.toString(), pos, figure(), explicit);
    if (!found) return null;
    const { from, items } = found;
    const known = new Set(items.map(({ name, writes }) => writes ?? name));
    return { from, options: items.map((item) => completionFor(item, known, from < pos, text)) };
  };
}

function completionFor(
  suggestion: Suggestion,
  known: ReadonlySet<string>,
  isTyped: boolean,
  text: SuggestionText,
): Completion {
  const { name, group, takes, writes, fits } = suggestion;
  const order = GROUPS.indexOf(group);
  const required = Object.keys(takes ?? {}).filter((each) => takes?.[each]?.required);
  return {
    label: name,
    detail: takes ? `(${required.join(", ")})` : text.holds(suggestion),
    info: text.about(suggestion),
    boost: fits ? MOST_BOOST : -order,
    section: { name: text.group(group), rank: isTyped ? "dynamic" : fits ? -1 : order },
    apply: (view, completion, from, to) => {
      const written = writes ?? name;
      const [typed, after] = [view.state.sliceDoc(from, to), view.state.sliceDoc(to)];
      const isIcon = group === SuggestionGroup.Icons;
      const [icon = ""] = ICON.exec(after) ?? [];
      const end = to + (isIcon ? icon : restOfName(typed, after, written, known)).length;
      if (takes && !writes) applyCall(view, completion, from, end, takes);
      else {
        view.dispatch({
          ...insertCompletionText(view.state, written, from, end),
          annotations: pickedCompletion.of(completion),
        });
      }
    },
  };
}

export function restOfName(
  typed: string,
  after: string,
  written: string,
  known: ReadonlySet<string>,
): string {
  const [ending = ""] = /\W?$/.exec(written) ?? [];
  const [more = ""] = WORD.exec(after) ?? [];
  const isName =
    isNext(ending || "(", after.slice(more.length)) || known.has(typed + more + ending);
  const rest = typed !== "" && isName ? more : "";
  if (!isNext(ending, after.slice(rest.length))) return rest;
  return after.slice(0, after.indexOf(ending, rest.length) + ending.length);
}

function isNext(mark: string, after: string): boolean {
  return after.trimStart().startsWith(mark);
}

function applyCall(
  view: EditorView,
  completion: Completion,
  from: number,
  to: number,
  takes: Signature,
) {
  const { state } = view;
  const { label } = completion;
  const hasBrackets = isNext("(", state.sliceDoc(to, state.doc.lineAt(to).to));
  const [first] = Object.values(takes);
  const isOpen = !hasBrackets && first !== undefined;
  const named = state.update(insertCompletionText(state, label, from, to)).state;
  view.dispatch({
    ...insertCompletionText(state, hasBrackets ? label : `${label}()`, from, to),
    ...(isOpen && {
      selection: { anchor: from + label.length + 1 },
      effects: insertBracket(named, "(")?.effects,
    }),
    annotations: pickedCompletion.of(completion),
  });
  const isWords = isOpen && first.required && QUOTED.includes(first.type);
  const quoted = isWords && insertBracket(view.state, '"');
  if (quoted) view.dispatch(quoted);
}
