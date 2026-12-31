import { stepForLine } from "@present/figure";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { TooltipProvider } from "@/components/ui/tooltip";

import { Canvas } from "./canvas/canvas";
import type { CodeEditor, CodeUpdate, History } from "./code/code-editor";
import { CodePane } from "./code/code-pane";
import { describeError } from "./describe-error";
import { Notice } from "./notice";
import { TimelineHeader } from "./timeline/timeline-header";
import { useTransport } from "./timeline/use-transport";
import { TopBar } from "./top-bar";
import { CommandHandlers, type Handlers } from "./use-commands";
import { useFigure } from "./use-figure";
import { useShortcuts } from "./use-shortcuts";

export function FigureEditor({ initialText }: { initialText: string }) {
  const t = useTranslations();
  const editor = useRef<CodeEditor>(null);
  const { text, figure, error, run } = useFigure(initialText);
  const transport = useTransport(figure);
  const { moment, rest } = transport;
  const { step } = moment;
  const [history, setHistory] = useState<History>({ canUndo: false, canRedo: false });

  const isGood = error === null;
  const mistake = error && describeError(t, error);

  const canPlay = transport.isPlaying || (isGood && transport.canPlay);
  const handlers: Handlers = {
    ...(canPlay && { playOrPause: transport.playOrPause }),
    goBack: () => transport.nudge(-1),
    goForward: () => transport.nudge(1),
    goToStart: transport.goToStart,
    goToEnd: transport.goToEnd,
  };
  useShortcuts({ transport, handlers });

  const onUpdate = ({ text: changed, visited, history: past }: CodeUpdate) => {
    let latest = { figure, error };
    if (changed !== null) {
      void window.api.changeFigure(changed);
      setHistory(past);
      latest = run(changed);
    }
    if (!visited || latest.error) return;
    const next = stepForLine(latest.figure, visited, step);
    if (next !== step) rest(next);
  };

  useEffect(() => {
    const mistaken = error && mistake !== null ? { ...error, message: mistake } : null;
    editor.current?.underline(text, mistaken);
  }, [text, error, mistake]);

  return (
    <CommandHandlers value={handlers}>
      <TooltipProvider>
        <div className="group/editor grid h-screen grid-cols-[minmax(0,1fr)_clamp(16rem,28vw,22.5rem)] grid-rows-[auto_minmax(0,1fr)] select-none [&_:disabled]:delay-500">
          <div className="col-span-full">
            <TopBar
              history={history}
              isPlaying={transport.isPlaying}
              onCommand={(command) => editor.current?.[command]()}
            />
          </div>
          <main className="flex min-w-0 flex-col">
            <Canvas figure={figure} moment={moment} isEnabled={isGood} />
            <Notice
              mistake={
                error && mistake !== null
                  ? t("Figure.errors.line", { line: lineAt(text, error.from), message: mistake })
                  : null
              }
            />
            <TimelineHeader figure={figure} transport={transport} />
          </main>
          <section aria-label={t("Authoring.code.title")} className="flex flex-col border-l">
            <h2 className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground">
              {t("Authoring.code.title")}
            </h2>
            <CodePane ref={editor} text={initialText} figure={figure} onUpdate={onUpdate} />
          </section>
        </div>
      </TooltipProvider>
    </CommandHandlers>
  );
}

function lineAt(text: string, position: number): number {
  return text.slice(0, position).split("\n").length;
}
