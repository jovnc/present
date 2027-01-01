import { fail, FigureErrorCode } from "../errors";
import type { Align } from "../objects/shape";
import type { Side } from "../objects/slide";
import type { Span } from "../syntax/tree";
import { type Method, method } from "./method";
import type { Run } from "./run";
import { WebPage, type WHOLE } from "./values";

export const WEB_PAGE = "WebPage";

export enum PageEntrance {
  Slide = "slide",
  Push = "push",
  Load = "load",
}

export enum CameraMotion {
  Zoom = "zoom",
  Fade = "fade",
  Jump = "jump",
}

export type CameraTarget =
  | Side.Top
  | Side.Bottom
  | typeof WHOLE
  | { x: number; y: number; width: number; height?: number };

type Entering =
  | { entrance: PageEntrance.Slide | PageEntrance.Load }
  | { entrance: PageEntrance.Push; from: Align };

type Aiming = { motion: CameraMotion; target: CameraTarget };

type Called = { source: Span; callers: Span[] };

export type PageMoves = {
  entering: (Called & Entering & { page: WebPage }) | null;
  camera: (Called & Aiming & { page: WebPage }) | null;
};

export type PageCall = Called & { step: number; page: WebPage; does: Entering | Aiming | null };

export const PAGE_VERBS: Record<string, Method<WebPage>> = {
  zoom_to: cameraVerb(CameraMotion.Zoom),
  fade_to: cameraVerb(CameraMotion.Fade),
  jump_to: cameraVerb(CameraMotion.Jump),
  slide_in: method({}, (page, _args, at, run) =>
    record(page, { entrance: PageEntrance.Slide }, at, run),
  ),
  push_in: method({ side: { type: "align", required: true } }, (page, { side }, at, run) =>
    record(page, { entrance: PageEntrance.Push, from: side }, at, run),
  ),
  load_in: method({}, (page, _args, at, run) =>
    record(page, { entrance: PageEntrance.Load }, at, run),
  ),
};

function cameraVerb(motion: CameraMotion): Method<WebPage> {
  return method({ target: { type: "target", required: true } }, (page, { target }, at, run) =>
    record(page, { motion, target }, at, run),
  );
}

export function makePage(name: string, { from, to }: Span, run: Run): WebPage {
  const call = { from, to };
  return record(new WebPage(name, { step: run.timeline.now().step, call }), null, call, run);
}

function record(
  page: WebPage,
  does: PageCall["does"],
  { from, to }: Span,
  { timeline, pageCalls, calls }: Run,
): WebPage {
  const { step } = timeline.now();
  pageCalls.push({
    step,
    page,
    does,
    source: { from, to },
    callers: calls.map(({ call }) => call),
  });
  return page;
}

export function pageMovesIn(calls: readonly PageCall[], steps: number): PageMoves[] {
  const moves = Array.from({ length: steps }, (): PageMoves => ({ entering: null, camera: null }));
  const entrances = new Map<WebPage, { step: number; verb: string }>();
  for (const { step, page, does } of calls) {
    if (!does || !("entrance" in does) || entrances.has(page)) continue;
    entrances.set(page, { step, verb: `${does.entrance}_in` });
  }
  let showing: WebPage | null = null;
  for (const { step, page, does, ...called } of calls) {
    const move = moves[step];
    if (!move || (does === null && entrances.has(page))) continue;
    if (does && "motion" in does) {
      if (page !== showing) {
        const first = entrances.get(page);
        if (!first || first.step <= step) failNotShowing({ page, ...called });
        const { verb } = first;
        fail(called.source, { code: FigureErrorCode.PageComesLater, page: page.name, verb });
      }
      if (move.camera) fail(called.source, { code: FigureErrorCode.SecondCameraMove });
      move.camera = { page, ...does, ...called };
      continue;
    }
    if (move.entering) fail(called.source, { code: FigureErrorCode.SecondPageChange });
    if (move.camera && move.camera.page !== page) failNotShowing(move.camera);
    move.entering = { page, ...(does ?? { entrance: PageEntrance.Slide }), ...called };
    showing = page;
  }
  return moves;
}

function failNotShowing({ page, source }: Called & { page: WebPage }): never {
  fail(source, { code: FigureErrorCode.PageNotShowing, page: page.name });
}
