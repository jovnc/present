import { t } from "@shared/i18n/messages";
import { Menu, type MenuItemConstructorOptions } from "electron";

import { chooseAndOpenPresentationFile } from "./features/presentation-file/presentation-file";

export function setApplicationMenu() {
  const isMac = process.platform === "darwin";
  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [{ role: "appMenu" } as const] : []),
    {
      label: t("Menu.file"),
      submenu: [
        {
          label: t("Menu.open"),
          accelerator: "CmdOrCtrl+O",
          click: () => void chooseAndOpenPresentationFile(),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
