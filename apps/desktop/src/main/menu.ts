import { t } from "@shared/i18n/messages";
import { Menu, type MenuItemConstructorOptions } from "electron";

import { chooseAndOpenConfig } from "./features/config/config";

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
          click: () => void chooseAndOpenConfig(),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
