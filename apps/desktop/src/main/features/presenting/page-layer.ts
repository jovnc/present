import type { CameraTransform } from "@present/core";
import { PageIssueCode } from "@shared/features/presenting/constants";
import {
  type PageIssue,
  pageIssueChannel,
  type PageLayout,
  pageLaidOutChannel,
  type PagePlace,
} from "@shared/features/presenting/ipc";
import type { BaseWindow, WebContents } from "electron";

import type { ResolvedPage } from "./page-files";
import { createPresentingPage, type PresentingPage } from "./presenting-page";

export type FindPage = (page: string) => Promise<ResolvedPage> | null;

type PageLayer = ReturnType<typeof createPageLayer>;

const layers = new Map<WebContents, PageLayer>();

export function addPageLayer(window: BaseWindow, top: WebContents, findPage: FindPage) {
  const layer = createPageLayer(window, top, findPage);
  layers.set(top, layer);
  window.on("focus", layer.retry);
  window.on("closed", () => {
    layers.delete(top);
    layer.close();
  });
}

export async function showPage(page: string | null, sender: WebContents) {
  await layerUnder(sender).show(page);
}

export function placePage(place: PagePlace, sender: WebContents) {
  layerUnder(sender).moveTo(place);
}

export async function moveCamera(
  transform: CameraTransform,
  durationMs: number,
  sender: WebContents,
) {
  await layerUnder(sender).page()?.moveCamera(transform, durationMs);
}

export async function capturePage(sender: WebContents): Promise<string | null> {
  return (await layerUnder(sender).page()?.capture()) ?? null;
}

export function retryPage(contents: WebContents) {
  layers.get(contents)?.retry();
}

function layerUnder(contents: WebContents): PageLayer {
  const layer = layers.get(contents);
  if (!layer) throw new Error("No web page can show in this window");
  return layer;
}

function createPageLayer(window: BaseWindow, top: WebContents, findPage: FindPage) {
  let view: PresentingPage | null = null;
  let place: PagePlace | null = null;
  let asked: string | null = null;
  let hasIssue = false;
  let failed: string | null = null;
  let found: { page: string; url: string } | null = null;

  const report = (page: string, code: PageIssueCode | null) =>
    top.send(pageIssueChannel, { page, code } satisfies PageIssue);

  const onLoaded = (url: string) => {
    if (found?.url !== url || failed !== found.page) return;
    failed = null;
    report(found.page, null);
  };

  const onFailed = (url: string) => {
    if (found?.url !== url || window.isDestroyed()) return;
    failed = found.page;
    report(failed, PageIssueCode.PageNotLoaded);
  };

  const onLayout = ({ page: url, ...layout }: PageLayout) => {
    if (found?.url !== url) return;
    top.send(pageLaidOutChannel, { page: found.page, ...layout } satisfies PageLayout);
  };

  const addView = (): PresentingPage => {
    const added = createPresentingPage({ onLayout, onLoaded, onFailed });
    window.contentView.addChildView(added.view, 0);
    if (place) added.moveTo(place);
    return added;
  };

  const show = async (page: string | null) => {
    asked = page;
    hasIssue = false;
    if (page === null) {
      view?.show(null);
      return;
    }
    const finding = findPage(page);
    if (!finding) throw new Error("Rejected a page that isn't in the presentation");
    const result = await finding;
    if (asked !== page || window.isDestroyed()) return;
    if ("issue" in result) {
      hasIssue = true;
      view?.show(null);
    } else {
      found = { page, url: result.url };
      view ??= addView();
      view.show(result.url);
    }
    const loading = failed === page ? PageIssueCode.PageNotLoaded : null;
    report(page, "issue" in result ? result.issue : loading);
  };

  return {
    page: () => view,
    show,
    retry: () => {
      if (hasIssue || (asked !== null && asked === failed)) void show(asked);
    },
    moveTo: (next: PagePlace) => {
      place = next;
      view?.moveTo(next);
    },
    close: () => view?.view.webContents.close(),
  };
}
