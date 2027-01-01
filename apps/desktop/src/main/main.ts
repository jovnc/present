import { app, BaseWindow } from "electron";

import { openFigure } from "./features/authoring/authoring-window";
import { closeEditedFigures, hasEditedFigures } from "./features/authoring/close-figure";
import { filePathFromArgs } from "./features/open-file/file-path";
import { launchWithoutFile } from "./features/open-file/open-file";
import { registerPageScheme, servePages } from "./features/presenting/page-protocol";
import { restoreSettings } from "./features/settings/settings";
import { registerAuthoringIpc } from "./ipc/authoring";
import { registerPresentingIpc } from "./ipc/presenting";
import { registerSettingsIpc } from "./ipc/settings";
import { setApplicationMenu } from "./menu";

const isMac = process.platform === "darwin";

app.enableSandbox();
registerPageScheme();
app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event) => event.preventDefault());
});

if (process.env["PRESENT_HIDE_WINDOWS"]) {
  BaseWindow.prototype.show = () => {};
  // Asking to save would bring the hidden window on screen and wait for an answer.
  app.on("before-quit", () => app.exit());
}

void app.whenReady().then(async () => {
  servePages();
  registerPresentingIpc();
  registerAuthoringIpc();
  registerSettingsIpc();
  setApplicationMenu();
  restoreSettings();

  const path = filePathFromArgs(process.argv);
  if (!path) await launchWithoutFile();
  else if (!(await openFigure(path)) && !isMac) app.quit();

  app.on("activate", () => {
    if (BaseWindow.getAllWindows().length === 0) void launchWithoutFile();
  });
});

app.on("before-quit", (event) => {
  if (!hasEditedFigures()) return;
  event.preventDefault();
  void closeEditedFigures().then((closed) => {
    if (closed) app.quit();
  });
});

app.on("window-all-closed", () => {
  if (!isMac) app.quit();
});
