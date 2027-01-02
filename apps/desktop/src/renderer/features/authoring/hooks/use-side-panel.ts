import type { Span } from "@present/figure";
import { PanelTab } from "@shared/features/settings/constants";
import { type RefObject, useEffect, useRef } from "react";

import { useSettings } from "@/features/settings/hooks/use-settings";

import type { CodeEditor } from "../code/code-editor";
import type { SelectionState } from "../model/hooks/use-selection";

export function useSidePanel(
  editor: RefObject<CodeEditor | null>,
  { play, selected, select }: SelectionState,
) {
  const { showPanel, panelTab } = useSettings();
  const wanted = useRef<Span | null>(null);
  const isCodeShown = showPanel && panelTab === PanelTab.Code;

  useEffect(() => {
    if (isCodeShown && wanted.current) editor.current?.show(wanted.current);
    wanted.current = null;
  }, [editor, isCodeShown]);

  return {
    toggle: () => void window.api.changeSettings({ showPanel: !showPanel }),
    open: (tab: PanelTab) => {
      if (tab === PanelTab.Format && play) select(selected);
      openTab(tab);
    },
    openFormat,
    openAnimate: () => {
      if (!showPanel || panelTab !== PanelTab.Animate) openTab(PanelTab.Animate);
    },
    openFormatOnSelect: () => {
      if (!showPanel || isCodeShown) openFormat();
    },
    showCode: (span: Span) => {
      if (isCodeShown) editor.current?.show(span);
      else {
        wanted.current = span;
        openTab(PanelTab.Code);
      }
    },
  };
}

function openFormat() {
  openTab(PanelTab.Format);
}

function openTab(panelTab: PanelTab) {
  void window.api.changeSettings({ showPanel: true, panelTab });
}
