// @vitest-environment jsdom
import { dropAt, moverFor, type Point } from "@present/figure";
import { settingsSchema } from "@shared/features/settings/settings";
import { locale, messages } from "@shared/i18n/messages";
import { act, renderHook } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { IntlProvider } from "use-intl";
import { expect, it, vi } from "vitest";

import { run } from "@/fixtures/run";

import { type NoticeAction, useOutcomes } from "./use-outcomes";
import { useSelection } from "./use-selection";

vi.mock(import("@/features/settings/hooks/use-settings"), () => ({
  useSettings: () => settingsSchema.parse({}),
}));

const STEP = 1;
const { changeEveryStep } = messages.Authoring.notices;

it("moves a thing dragged twice from this step on, and Change every step takes both drags", () => {
  const editor = editing('box = Box("a", at=(20, 20))\nstep()\nbox.pulse()\n');

  editor.drag({ x: 5, y: -3 });
  editor.drag({ x: 5, y: -3 });
  expect(editor.code()).toBe(
    'box = Box("a", at=(20, 20))\nstep()\nbox.pulse()\nbox.glide_to((30, 14))\n',
  );

  editor.press(changeEveryStep);
  expect(editor.code()).toBe('box = Box("a", at=(30, 14))\nstep()\nbox.pulse()\n');
});

function editing(source: string) {
  const { result } = renderHook(
    () => {
      const [figure, write] = useState(() => run(source));
      const [action, setAction] = useState<NoticeAction>();
      const selection = useSelection(figure, STEP);
      const outcomes = useOutcomes({
        figure,
        step: STEP,
        selection,
        write: (next) => write(next),
        onNotice: (_, next) => setAction(next),
        onEdit: () => {},
        onMade: () => {},
        onShowCode: () => {},
      });
      return { figure, action, outcomes };
    },
    { wrapper: Messages },
  );

  return {
    code: () => result.current.figure.program.source,
    drag: (by: Point) => {
      const { figure, outcomes } = result.current;
      const { plan } = moverFor(figure, figure.objects, { step: STEP, seconds: Infinity });
      const drop = plan.ok ? dropAt(plan.moves, by) : null;
      if (!drop) throw new Error("The thing can't be dragged");
      act(() => outcomes.finish({ figure: drop.figure, picked: figure.objects }));
    },
    press: (label: string) => {
      const { action } = result.current;
      if (action?.label !== label) throw new Error(`The notice has no "${label}"`);
      act(action.onClick);
    },
  };
}

function Messages({ children }: { children: ReactNode }) {
  return (
    <IntlProvider locale={locale} messages={messages}>
      {children}
    </IntlProvider>
  );
}
