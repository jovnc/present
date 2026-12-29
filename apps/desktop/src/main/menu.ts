import { t } from "@shared/i18n/messages";
import { Menu, type MenuItemConstructorOptions } from "electron";

import { openNewFigure } from "./features/authoring/authoring-window";
import { chooseAndOpenFile } from "./features/open-file/open-file";

export function setApplicationMenu() {
  const isMac = process.platform === "darwin";
  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: "appMenu" } as const] : []),
    {
      label: t("Menu.file"),
      submenu: [
        { label: t("Menu.newFigure"), accelerator: "CmdOrCtrl+N", click: openNewFigure },
        {
          label: t("Menu.open"),
          accelerator: "CmdOrCtrl+O",
          click: () => void chooseAndOpenFile(),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
