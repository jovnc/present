import { app, BaseWindow } from "electron";

import {
  chooseAndOpenPresentationFile,
  openPresentationFile,
  presentationPathFromArgs,
} from "./features/presentation-file/presentation-file";
import { registerPresentingIpc } from "./features/presenting/presenting.ipc";
import { setApplicationMenu } from "./menu";

const isMac = process.platform === "darwin";

app.enableSandbox();

if (process.env["PRESENT_HIDE_WINDOWS"]) BaseWindow.prototype.show = () => {};

void app.whenReady().then(async () => {
  registerPresentingIpc();
  setApplicationMenu();

  const path = presentationPathFromArgs(process.argv);
  const opened = path ? await openPresentationFile(path) : await chooseAndOpenPresentationFile();
  if (!opened && (!path || !isMac)) app.quit();

  app.on("activate", () => {
    if (BaseWindow.getAllWindows().length === 0) void chooseAndOpenPresentationFile();
  });
});

app.on("window-all-closed", () => {
  if (!isMac) app.quit();
});
