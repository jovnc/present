import type { Presentation } from "@present/core";

export type Api = {
  getPresentation: () => Promise<Presentation>;
  showPage: (url: string | null) => Promise<void>;
  closePresentation: () => Promise<void>;
};
