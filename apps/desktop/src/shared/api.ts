import type { CameraTransform, Presentation } from "@present/core";

import type { PageLayout } from "./features/presenting/ipc";

export type Api = {
  getPresentation: () => Promise<Presentation>;
  showPage: (url: string | null) => Promise<void>;
  moveCamera: (transform: CameraTransform, durationMs: number) => Promise<void>;
  capturePage: () => Promise<string | null>;
  onPageLayout: (listener: (layout: PageLayout) => void) => () => void;
  closePresenting: () => Promise<void>;
  getFigure: () => Promise<string>;
};
