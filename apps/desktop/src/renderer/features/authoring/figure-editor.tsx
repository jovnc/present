import { useTranslations } from "use-intl";

import { Canvas } from "./canvas/canvas";
import { describeError } from "./describe-error";
import { Notice } from "./notice";
import { useFigure } from "./use-figure";

export function FigureEditor({ text }: { text: string }) {
  const t = useTranslations();
  const { figure, error } = useFigure(text);
  const mistake = error && describeError(t, error);
  return (
    <main className="flex h-screen flex-col">
      <Canvas figure={figure} isEnabled={error === null} />
      <Notice
        mistake={
          error && mistake !== null
            ? t("Figure.errors.line", { line: lineAt(text, error.from), message: mistake })
            : null
        }
      />
    </main>
  );
}

function lineAt(text: string, position: number): number {
  return text.slice(0, position).split("\n").length;
}
