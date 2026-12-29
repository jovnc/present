import { type Extension, StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView, WidgetType } from "@codemirror/view";
import type { Edit, Span } from "@present/figure";

const setMarks = StateEffect.define<DecorationSet>();
const chosenMark = Decoration.mark({ class: "cm-chosen" });

export const codeMarks: Extension = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (marks, { changes, effects }) =>
    effects.find((effect) => effect.is(setMarks))?.value ?? marks.map(changes),
  provide: (field) => EditorView.decorations.from(field),
});

export function markCode(chosen: readonly Span[], edits: readonly Edit[]) {
  const marked = chosen.map(({ from, to }) => chosenMark.range(from, to));
  return setMarks.of(Decoration.set([...marked, ...edits.map(previewOf)], true));
}

function previewOf({ from, to, insert }: Edit) {
  const widget = new PreviewText(insert);
  return from === to
    ? Decoration.widget({ widget, side: 1 }).range(from)
    : Decoration.replace({ widget }).range(from, to);
}

class PreviewText extends WidgetType {
  constructor(readonly text: string) {
    super();
  }

  override eq(other: PreviewText) {
    return other.text === this.text;
  }

  override toDOM() {
    const text = document.createElement("span");
    text.className = "cm-lit";
    text.textContent = this.text;
    return text;
  }
}
