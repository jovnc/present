import { join } from "node:path";

import { IMAGES_ARGUMENT } from "@shared/features/authoring/constants";
import { type BaseWindow, type WebContents, WebContentsView } from "electron";

import { rendererUrl } from "./renderer-url";

const TRANSPARENT = "#00000000";

export function addAppView(window: BaseWindow, route: string, imagesAt: string): WebContents {
  const view = new WebContentsView({
    webPreferences: {
      preload: join(import.meta.dirname, "preload.cjs"),
      additionalArguments: [`${IMAGES_ARGUMENT}${imagesAt}`],
    },
  });
  const contents = view.webContents;
  view.setBackgroundColor(TRANSPARENT);
  window.contentView.addChildView(view);

  const fitToWindow = () => {
    const [width = 0, height = 0] = window.getContentSize();
    view.setBounds({ x: 0, y: 0, width, height });
  };
  fitToWindow();
  window.on("resize", fitToWindow);

  contents.once("did-finish-load", () => {
    window.show();
    contents.focus();
  });
  window.on("closed", () => contents.close());
  void contents.loadURL(`${rendererUrl()}#${route}`);
  return contents;
}
