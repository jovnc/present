import type { Span } from "@present/figure";
import { PanelTab } from "@shared/features/settings/constants";
import { type RefObject, useEffect, useRef } from "react";

import { useSettings } from "@/features/settings/use-settings";

import type { CodeEditor } from "./code/code-editor";

export function useSidePanel(editor: RefObject<CodeEditor | null>) {
  const { showPanel, panelTab } = useSettings();
  const wanted = useRef<Span | null>(null);
  const isCodeShown = showPanel && panelTab === PanelTab.Code;

  useEffect(() => {
    if (isCodeShown && wanted.current) editor.current?.show(wanted.current);
    wanted.current = null;
  }, [editor, isCodeShown]);

  return {
    toggle: () => void window.api.changeSettings({ showPanel: !showPanel }),
    openFormat: () => openTab(PanelTab.Format),
    showCode: (span: Span) => {
      if (isCodeShown) editor.current?.show(span);
      else {
        wanted.current = span;
        openTab(PanelTab.Code);
      }
    },
  };
}

function openTab(panelTab: PanelTab) {
  void window.api.changeSettings({ showPanel: true, panelTab });
}
