import { stepForLine } from "@present/figure";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { TooltipProvider } from "@/components/ui/tooltip";

import { Canvas } from "./canvas/canvas";
import type { CodeEditor, CodeUpdate, History } from "./code/code-editor";
import { CodePane } from "./code/code-pane";
import { describeError } from "./describe-error";
import { Notice } from "./notice";
import { TopBar } from "./top-bar";
import { useFigure } from "./use-figure";

export function FigureEditor({ initialText }: { initialText: string }) {
  const t = useTranslations();
  const editor = useRef<CodeEditor>(null);
  const { text, figure, error, run } = useFigure(initialText);
  const [place, setPlace] = useState(0);
  const step = Math.min(place, figure.stepLengths.length - 1);
  const [history, setHistory] = useState<History>({ canUndo: false, canRedo: false });

  const isGood = error === null;
  const mistake = error && describeError(t, error);

  const onUpdate = ({ text: changed, visited, history: past }: CodeUpdate) => {
    let latest = { figure, error };
    if (changed !== null) {
      void window.api.changeFigure(changed);
      setHistory(past);
      latest = run(changed);
    }
    if (visited && !latest.error) setPlace(stepForLine(latest.figure, visited, step));
  };

  useEffect(() => {
    const mistaken = error && mistake !== null ? { ...error, message: mistake } : null;
    editor.current?.underline(text, mistaken);
  }, [text, error, mistake]);

  return (
    <TooltipProvider>
      <div className="group/editor grid h-screen grid-cols-[minmax(0,1fr)_clamp(16rem,28vw,22.5rem)] grid-rows-[auto_minmax(0,1fr)] select-none [&_:disabled]:delay-500">
        <div className="col-span-full">
          <TopBar history={history} onCommand={(command) => editor.current?.[command]()} />
        </div>
        <main className="flex min-w-0 flex-col">
          <Canvas figure={figure} step={step} isEnabled={isGood} />
          <Notice
            mistake={
              error && mistake !== null
                ? t("Figure.errors.line", { line: lineAt(text, error.from), message: mistake })
                : null
            }
          />
        </main>
        <section aria-label={t("Authoring.code.title")} className="flex flex-col border-l">
          <h2 className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground">
            {t("Authoring.code.title")}
          </h2>
          <CodePane ref={editor} text={initialText} figure={figure} onUpdate={onUpdate} />
        </section>
      </div>
    </TooltipProvider>
  );
}

function lineAt(text: string, position: number): number {
  return text.slice(0, position).split("\n").length;
}
