import type { Span } from "@present/figure";
import { PanelTab } from "@shared/features/settings/constants";
import { type RefObject, useEffect, useRef } from "react";

import { useSettings } from "@/features/settings/use-settings";

import type { CodeEditor } from "./code/code-editor";

// Opening the panel moves the slide, so a double-click has to land first.
const DOUBLE_CLICK_MS = 300;

export function useSidePanel(editor: RefObject<CodeEditor | null>) {
  const { showPanel, panelTab } = useSettings();
  const wanted = useRef<Span | null>(null);
  const opening = useRef<number>(undefined);
  const isCodeShown = showPanel && panelTab === PanelTab.Code;

  useEffect(() => {
    if (isCodeShown && wanted.current) editor.current?.show(wanted.current);
    wanted.current = null;
  }, [editor, isCodeShown]);

  return {
    toggle: () => void window.api.changeSettings({ showPanel: !showPanel }),
    openFormat,
    openFormatOnSelect: () => {
      if (!showPanel) opening.current = window.setTimeout(openFormat, DOUBLE_CLICK_MS);
      else if (isCodeShown) openFormat();
    },
    cancelOpening: () => window.clearTimeout(opening.current),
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
