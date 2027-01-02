import type { CameraTransform } from "@present/core";

import type { AuthoringCommand } from "./features/authoring/constants";
import type { AddedImage, ChosenImage, NamedPage } from "./features/authoring/ipc";
import type { PageIssue, PageLayout, PagePlace, Presented } from "./features/presenting/ipc";
import type { Settings } from "./features/settings/settings";

export type Subscribe<Payload> = (listener: (payload: Payload) => void) => () => void;

export type Api = {
  getPresented: () => Promise<Presented>;
  showPage: (page: string | null) => Promise<void>;
  placePage: (place: PagePlace) => Promise<void>;
  moveCamera: (transform: CameraTransform, durationMs: number) => Promise<void>;
  capturePage: () => Promise<string | null>;
  onPageLayout: Subscribe<PageLayout>;
  onPageIssue: Subscribe<PageIssue>;
  closePresenting: () => Promise<void>;
  getFigure: () => Promise<string>;
  changeFigure: (text: string) => Promise<void>;
  presentFigure: (step: number) => Promise<void>;
  choosePage: () => Promise<NamedPage | null>;
  namePage: (file: File) => Promise<NamedPage>;
  imagesAt: string;
  chooseImages: () => Promise<readonly ChosenImage[]>;
  addImage: (file: File) => Promise<AddedImage>;
  imageVersions: (names: readonly string[]) => Promise<Record<string, number>>;
  markCopied: (text: string) => Promise<void>;
  bringImages: (text: string) => Promise<string>;
  onAuthoringCommand: Subscribe<AuthoringCommand>;
  onFigureReloaded: Subscribe<string>;
  getSettings: () => Promise<Settings>;
  changeSettings: (change: Partial<Settings>) => Promise<void>;
  onSettingsChanged: Subscribe<Settings>;
  onOpenSettings: Subscribe<void>;
};
