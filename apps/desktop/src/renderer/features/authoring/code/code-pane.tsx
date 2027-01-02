import { type Figure, SuggestionGroup } from "@present/figure";
import { AuthoringCommand } from "@shared/features/authoring/constants";
import { type Ref, useEffectEvent, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { useMessages, useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/hooks/use-settings";

import { completionsFor } from "./code-completions";
import { type CodeEditor, type CodeUpdate, createCodeEditor } from "./code-editor";

const EXPLAINED = [SuggestionGroup.Animations, SuggestionGroup.Placements, SuggestionGroup.Objects];

type CodePaneProps = {
  ref: Ref<CodeEditor>;
  text: string;
  figure: Figure;
  onUpdate: (update: CodeUpdate) => void;
};

export function CodePane({ ref, text, figure, onUpdate }: CodePaneProps) {
  const t = useTranslations();
  const { codeSize } = useSettings();
  const about: Record<string, string> = useMessages().Figure.descriptions;
  const parent = useRef<HTMLDivElement>(null);
  const editor = useRef<ReturnType<typeof createCodeEditor>>(null);

  const report = useEffectEvent(onUpdate);
  const latestFigure = useEffectEvent(() => figure);
  const create = useEffectEvent((element: HTMLElement) =>
    createCodeEditor({
      parent: element,
      text,
      label: t("Authoring.code.title"),
      onUpdate: (update) => report(update),
      completions: completionsFor(() => latestFigure(), {
        group: (group) => t(`Authoring.code.suggestions.${group}`),
        about: ({ name, group }) => (EXPLAINED.includes(group) ? about[name] : undefined),
        holds: ({ holds }) => holds && t(`Figure.kinds.${holds}`),
      }),
    }),
  );

  useLayoutEffect(() => {
    if (!parent.current) return undefined;
    const created = create(parent.current);
    editor.current = created;
    const stopCommands = window.api.onAuthoringCommand((command) => {
      if (isTyping(document.activeElement, command)) document.execCommand(command);
      else created[command]();
    });
    const stopReloads = window.api.onFigureReloaded(created.replace);
    return () => {
      stopCommands();
      stopReloads();
      created.destroy();
    };
  }, []);

  useLayoutEffect(() => editor.current?.resize(codeSize), [codeSize]);

  useImperativeHandle(ref, () => editor.current!, []);

  return <div ref={parent} className="min-h-0 flex-1" />;
}

function isTyping(field: Element | null, command: AuthoringCommand): boolean {
  const isField = field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement;
  if (!isField) return false;
  const isUndone = command === AuthoringCommand.Redo && document.queryCommandEnabled(command);
  return isUndone || field.value !== field.dataset["written"];
}
