import type { CameraTransform } from "@present/core";

import type { AuthoringCommand } from "./features/authoring/constants";
import type { PageLayout, Presented } from "./features/presenting/ipc";
import type { Settings } from "./features/settings/settings";

export type Subscribe<Payload> = (listener: (payload: Payload) => void) => () => void;

export type Api = {
  getPresented: () => Promise<Presented>;
  showPage: (url: string | null) => Promise<void>;
  moveCamera: (transform: CameraTransform, durationMs: number) => Promise<void>;
  capturePage: () => Promise<string | null>;
  onPageLayout: Subscribe<PageLayout>;
  closePresenting: () => Promise<void>;
  getFigure: () => Promise<string>;
  changeFigure: (text: string) => Promise<void>;
  presentFigure: () => Promise<void>;
  onAuthoringCommand: Subscribe<AuthoringCommand>;
  onFigureReloaded: Subscribe<string>;
  getSettings: () => Promise<Settings>;
  changeSettings: (change: Partial<Settings>) => Promise<void>;
  onSettingsChanged: Subscribe<Settings>;
  onOpenSettings: Subscribe<void>;
};
