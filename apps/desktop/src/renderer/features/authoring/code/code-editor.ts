import {
  acceptCompletion,
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  type CompletionSource,
} from "@codemirror/autocomplete";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  insertNewlineAndIndent,
  isolateHistory,
  redo,
  redoDepth,
  undo,
  undoDepth,
} from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { indentUnit } from "@codemirror/language";
import { diagnosticCount, setDiagnostics } from "@codemirror/lint";
import { Compartment } from "@codemirror/state";
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
  type ViewUpdate,
} from "@codemirror/view";
import { type Edit, editsBetween, type Span } from "@present/figure";
import type { AuthoringCommand } from "@shared/features/authoring/constants";

import { needsNothing } from "./code-completions";
import { codeMarks, markCode } from "./code-marks";
import { codeTheme } from "./code-theme";

export type CodeEditor = Record<AuthoringCommand, () => void> & {
  write: (from: string, to: string, isRepeat?: boolean) => void;
  mark: (source: string, chosen: readonly Span[], edits: readonly Edit[]) => void;
  reveal: (source: string, from: number) => void;
  show: (span: Span) => void;
  underline: (source: string, mistake: (Span & { message: string }) | null) => void;
};

export type History = { canUndo: boolean; canRedo: boolean };

export type CodeUpdate = { text: string | null; visited: Span | null; history: History };

type Options = {
  parent: HTMLElement;
  text: string;
  label: string;
  completions: CompletionSource;
  onUpdate: (update: CodeUpdate) => void;
};

const USER_MOVES = ["input", "delete", "move", "select"];
const LINE_MARGIN = 40;
const MOST_UNDOS = 1000;

export function createCodeEditor({ parent, text, label, completions, onUpdate }: Options) {
  const report = ({ docChanged, transactions, state }: ViewUpdate) => {
    const isByHand = transactions.some((each) => USER_MOVES.some((move) => each.isUserEvent(move)));
    if (!docChanged && !isByHand) return;
    onUpdate({
      text: docChanged ? state.doc.toString() : null,
      visited: isByHand ? state.doc.lineAt(state.selection.main.head) : null,
      history: { canUndo: undoDepth(state) > 0, canRedo: redoDepth(state) > 0 },
    });
  };

  const textSize = new Compartment();
  const view = new EditorView({
    parent,
    doc: text,
    extensions: [
      lineNumbers(),
      history({ minDepth: MOST_UNDOS }),
      drawSelection(),
      EditorView.lineWrapping,
      highlightActiveLine(),
      highlightActiveLineGutter(),
      python(),
      indentUnit.of("    "),
      closeBrackets(),
      autocompletion({
        override: [completions],
        icons: false,
        activateOnTypingDelay: 0,
        activateOnCompletion: (completion) => !needsNothing(completion),
        compareCompletions: () => 0,
      }),
      keymap.of([
        ...closeBracketsKeymap,
        { key: "Tab", run: acceptCompletion },
        { key: "Enter", run: leaveEmptyCall },
        indentWithTab,
        ...defaultKeymap,
        ...historyKeymap,
      ]),
      EditorView.contentAttributes.of({ "aria-label": label }),
      EditorView.updateListener.of(report),
      codeMarks,
      codeTheme,
      textSize.of([]),
    ],
  });

  const isShowing = (source: string) => view.state.doc.toString() === source;
  const write = (from: string, to: string, isRepeat = false) => {
    const edits = editsBetween(from, to);
    if (edits.length === 0 || !isShowing(from)) return;
    view.dispatch({
      changes: edits,
      annotations: isRepeat ? [] : isolateHistory.of("before"),
    });
  };

  const editor: CodeEditor = {
    write,
    mark: (source, chosen, edits) => {
      if (!isShowing(source)) return;
      view.dispatch({ effects: markCode(chosen, edits) });
    },
    reveal: (source, from) => {
      if (!isShowing(source)) return;
      view.dispatch({ effects: EditorView.scrollIntoView(from, { yMargin: LINE_MARGIN }) });
    },
    show: ({ from, to }) => {
      view.dispatch({
        selection: { anchor: from, head: to },
        effects: EditorView.scrollIntoView(from, { y: "center" }),
      });
      view.focus();
    },
    underline: (source, mistake) => {
      if (!isShowing(source)) return;
      view.dispatch(setDiagnostics(view.state, mistake ? [{ ...mistake, severity: "error" }] : []));
    },
    undo: () => undo(view),
    redo: () => redo(view),
  };

  return {
    ...editor,
    replace: (next: string) => write(view.state.doc.toString(), next),
    resize: (pixels: number) => {
      const theme = EditorView.theme({ "&": { fontSize: `${pixels}px` } });
      view.dispatch({ effects: textSize.reconfigure(theme) });
    },
    destroy: () => view.destroy(),
  };
}

function leaveEmptyCall(view: EditorView): boolean {
  const { state } = view;
  const { head, empty } = state.selection.main;
  const isEmptyCall = empty && state.sliceDoc(head - 1, head + 1) === "()";
  const isDone = state.doc.lineAt(head).to === head + 1 && diagnosticCount(state) === 0;
  if (!isEmptyCall || !isDone) return false;
  view.dispatch({ selection: { anchor: head + 1 } });
  return insertNewlineAndIndent(view);
}
