import {
  addPage,
  aimCamera,
  type Arrival,
  cameraAt,
  type CameraMotion,
  type CameraTarget,
  changeAddress,
  changeArrival,
  changeMotion,
  type Figure,
  type PageAdded,
  pageAddress,
  pageAt,
  pageTitle,
  removePage,
} from "@present/figure";
import type { NamedPage } from "@shared/features/authoring/ipc";
import { useTranslations } from "use-intl";

import type { OutcomesOptions, useOutcomes } from "./use-outcomes";

type PageActionsOptions = OutcomesOptions & { onShow: (step: number) => void };

export type PageActions = ReturnType<typeof usePageActions>;

const LONE_LINK = /^https?:\/\/[^\s/]\S*$/i;

export function usePageActions(
  { figure, step, selection, onNotice, onMade, onShow }: PageActionsOptions,
  { commit, keep }: ReturnType<typeof useOutcomes>,
) {
  const t = useTranslations("Authoring.notices");
  const tIssues = useTranslations("Pages.issues");
  const { page: picked, pickPage, select } = selection;
  const start = figure.stepStarts[step - 1]?.[0];

  const keepAdded = (added: PageAdded | null) => {
    if (!commit(added, "cannotAdd", start) || !added) return;
    pickPage(added.page, added.figure);
    onMade();
  };

  const add = (address: string) => {
    const added = addPage(figure, address, step);
    if (!added || "figure" in added) {
      keepAdded(added);
      return;
    }
    const { refusal, page, step: at, inNewStep } = added;
    const action = inNewStep && {
      label: t("addInNewStep"),
      onClick: () => {
        keepAdded(inNewStep);
        onShow(step + 1);
      },
    };
    onNotice(t(refusal, { page: pageTitle(page.name), step: at + 1 }), action ?? undefined);
  };

  const change = (address: string) => {
    if (!picked || address === "" || address === picked.page.name) return;
    const { page } = picked;
    keep(changeAddress(figure, page, address), "cannotChange", page.made.call);
  };

  const moving = (at: number) => figure.pageMoves[at]?.camera?.source ?? pageAt(figure, at)?.source;

  const named = async (naming: Promise<NamedPage | null>, use: (page: string) => void) => {
    const found = await naming;
    if (!found) return;
    if (found.issue) onNotice(tIssues(found.issue, { page: found.page }));
    else use(found.page);
  };

  return {
    add: (typed: string) => add(pageAddress(typed)),
    addChosen: () => void named(window.api.choosePage(), add),
    drop: (dropped: File | string) => {
      if (typeof dropped === "string") add(pageAddress(dropped));
      else void named(window.api.namePage(dropped), add);
    },
    addPasted: (text: string): Figure | null => {
      const link = text.trim();
      const added = LONE_LINK.test(link) ? addPage(figure, pageAddress(link), step) : null;
      if (!added || !("figure" in added)) return null;
      keepAdded(added);
      return added.figure;
    },
    change: (typed: string) => change(pageAddress(typed)),
    changeToChosen: () => void named(window.api.choosePage(), change),
    comeIn: (arrival: Arrival) => {
      if (!picked) return;
      keep(changeArrival(figure, picked.step, arrival), "cannotChange", picked.source);
    },
    shown: { step, ...cameraAt(figure, step) },
    aim: (target: CameraTarget, at = step) =>
      keep(aimCamera(figure, at, target), "cannotChange", moving(at)),
    moveBy: (motion: CameraMotion) => {
      keep(changeMotion(figure, step, motion), "cannotChange", moving(step));
    },
    remove: () => {
      if (!picked) return;
      const { page } = picked;
      const shown = [...figure.stepLengths.keys()].filter(
        (each) => pageAt(figure, each)?.page === page,
      );
      if (!keep(removePage(figure, page), "cannotDelete", page.made.call)) return;
      select([]);
      if (shown.length > 1) onNotice(t("pageDeleted", { count: shown.length }));
    },
  };
}
