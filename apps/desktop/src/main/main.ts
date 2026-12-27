import { app, BaseWindow } from "electron";

import { chooseAndOpenConfig, configPathFromArgs, openConfig } from "./features/config/config";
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

  const path = configPathFromArgs(process.argv);
  const opened = path ? await openConfig(path) : await chooseAndOpenConfig();
  if (!opened && (!path || !isMac)) app.quit();

  app.on("activate", () => {
    if (BaseWindow.getAllWindows().length === 0) void chooseAndOpenConfig();
  });
});

app.on("window-all-closed", () => {
  if (!isMac) app.quit();
});
