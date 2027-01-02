import { editsBetween, type Figure } from "@present/figure";
import { type RefObject, useEffect, useEffectEvent, useMemo } from "react";

import type { SelectionState } from "../../model/hooks/use-selection";
import type { CodeEditor } from "../code-editor";

type ChosenCodeOptions = { figure: Figure; preview: Figure | null; selection: SelectionState };

export function useChosenCode(
  editor: RefObject<CodeEditor | null>,
  { figure, preview, selection }: ChosenCodeOptions,
) {
  const { selected, play, page, pickedOutsideCode } = selection;
  const { source } = figure.program;

  const chosen = useMemo(() => {
    if (page) return [page.page.made.call];
    return play ? [play.source] : selected.map(({ made }) => made.call);
  }, [play, page, selected]);
  const edits = useMemo(
    () => (preview ? editsBetween(source, preview.program.source) : []),
    [source, preview],
  );
  useEffect(() => {
    editor.current?.mark(source, chosen, edits);
  }, [editor, source, chosen, edits]);

  const reveal = useEffectEvent(() => {
    const [first] = edits.length > 0 ? edits : chosen;
    if (first) editor.current?.reveal(source, first.from);
  });
  useEffect(() => {
    if (pickedOutsideCode || preview) reveal();
  }, [pickedOutsideCode, preview]);
}
