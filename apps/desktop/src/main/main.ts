import { app, BaseWindow } from "electron";

import {
  chooseAndOpenPresentationFile,
  openPresentationFile,
  presentationPathFromArgs,
} from "./features/presentation-file/presentation-file";
import { registerPresentingIpc } from "./ipc/presenting";
import { setApplicationMenu } from "./menu";

const isMac = process.platform === "darwin";

app.enableSandbox();
app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event) => event.preventDefault());
});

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
