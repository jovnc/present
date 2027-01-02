import type { WebPage } from "../../language/values";
import type { Figure } from "../../run";
import { namesWithin } from "../../syntax/nodes";
import { freeName } from "../program/names";
import { NO_PAGE_MOVES } from "../program/pages";
import { additionsIn, addStep } from "../slide/adding/insert";
import { partsOf } from "./address";
import { changesOnlyPages, pageAt } from "./showing";

export enum PageRefusal {
  StepTaken = "pageStepTaken",
  CameraHere = "pageCameraHere",
  CameraLater = "pageCameraLater",
}

export type PageAdded = { figure: Figure; page: WebPage };

export type PageRefused = {
  refusal: PageRefusal;
  page: WebPage;
  step: number;
  inNewStep: PageAdded | null;
};

const USUAL_NAME = "page";

export function addPage(
  figure: Figure,
  address: string,
  step: number,
): PageAdded | PageRefused | null {
  const refused = refusalFor(figure, step);
  if (!refused) return pageAdded(figure, address, step);
  const isOnlyHere = refused.refusal !== PageRefusal.CameraLater;
  const next = isOnlyHere ? addStep(figure, step) : null;
  return { ...refused, inNewStep: next && pageAdded(next.figure, address, step + 1) };
}

function refusalFor(figure: Figure, step: number): Omit<PageRefused, "inNewStep"> | null {
  const { pageMoves } = figure;
  const showing = pageAt(figure, step);
  if (!showing) return null;
  const { page } = showing;
  for (let later = step + 1; later < pageMoves.length; later += 1) {
    const { entering, camera } = pageMoves[later] ?? NO_PAGE_MOVES;
    if (entering) break;
    if (camera) return { refusal: PageRefusal.CameraLater, page, step: later };
  }
  if (showing.step === step) return { refusal: PageRefusal.StepTaken, page, step };
  return pageMoves[step]?.camera ? { refusal: PageRefusal.CameraHere, page, step } : null;
}

function pageAdded(figure: Figure, address: string, step: number): PageAdded | null {
  for (const name of namesFor(figure, address)) {
    const line = `${name} = WebPage(${JSON.stringify(address)})`;
    for (const { figure: next } of additionsIn(figure, step, line)) {
      const entering = next.pageMoves[step]?.entering;
      if (entering?.page.name !== address) continue;
      const pageMoves = figure.pageMoves.with(step, { entering, camera: null });
      if (changesOnlyPages(figure, next, pageMoves)) return { figure: next, page: entering.page };
    }
  }
  return null;
}

export function namesFor(
  { program: { source, tree }, builtins }: Figure,
  address: string,
): string[] {
  const used = namesWithin(tree.topNode).map(({ from, to }) => source.slice(from, to));
  const taken = new Set([...used, ...builtins.keys()]);
  const { host, file } = partsOf(address);
  const [stem = ""] = (host ?? file).toLowerCase().split(".");
  const own = stem.replaceAll(/[^a-z\d]+/g, "_").replaceAll(/^_+|_+$/g, "");
  const isGood = /^[a-z]/.test(own) && !taken.has(own);
  return [...(isGood ? [own] : []), freeName(USUAL_NAME, taken)];
}
