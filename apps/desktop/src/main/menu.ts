import { AuthoringCommand } from "@shared/features/authoring/constants";
import { authoringCommandChannel } from "@shared/features/authoring/ipc";
import { openSettingsChannel } from "@shared/features/settings/ipc";
import { t } from "@shared/i18n/messages";
import { Menu, type MenuItemConstructorOptions } from "electron";

import { openNewFigure } from "./features/authoring/authoring-window";
import { figureIn, type OpenFigure } from "./features/authoring/open-figures";
import { saveFigure } from "./features/authoring/save-figure";
import { chooseAndOpenFile } from "./features/open-file/open-file";

export function setApplicationMenu() {
  const isMac = process.platform === "darwin";
  const settings = figureItem(t("Menu.settings"), "CmdOrCtrl+,", ({ window }) =>
    window.webContents.send(openSettingsChannel),
  );
  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? [appMenu(settings)] : []),
    {
      label: t("Menu.file"),
      submenu: [
        { label: t("Menu.newFigure"), accelerator: "CmdOrCtrl+N", click: openNewFigure },
        {
          label: t("Menu.open"),
          accelerator: "CmdOrCtrl+O",
          click: () => void chooseAndOpenFile(),
        },
        figureItem(t("Menu.save"), "CmdOrCtrl+S", saveFigure),
        { type: "separator" },
        ...(isMac
          ? [{ role: "close" } as const]
          : [settings, { type: "separator" } as const, { role: "quit" } as const]),
      ],
    },
    {
      label: t("Menu.edit"),
      submenu: [
        figureItem(t("Menu.undo"), "CmdOrCtrl+Z", (figure) => send(figure, AuthoringCommand.Undo)),
        figureItem(t("Menu.redo"), "Shift+CmdOrCtrl+Z", (figure) =>
          send(figure, AuthoringCommand.Redo),
        ),
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function appMenu(settings: MenuItemConstructorOptions): MenuItemConstructorOptions {
  return {
    role: "appMenu",
    submenu: [
      { role: "about" },
      { type: "separator" },
      settings,
      { type: "separator" },
      { role: "services" },
      { type: "separator" },
      { role: "hide" },
      { role: "hideOthers" },
      { role: "unhide" },
      { type: "separator" },
      { role: "quit" },
    ],
  };
}

function figureItem(
  label: string,
  accelerator: string,
  act: (figure: OpenFigure) => unknown,
): MenuItemConstructorOptions {
  return {
    label,
    accelerator,
    click: (_item, window) => {
      const figure = figureIn(window?.id);
      if (figure) void act(figure);
    },
  };
}

function send({ window }: OpenFigure, command: AuthoringCommand) {
  window.webContents.send(authoringCommandChannel, command);
}
