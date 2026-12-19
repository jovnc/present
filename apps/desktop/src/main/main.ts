import { join } from "node:path";

import { app, BrowserWindow, shell } from "electron";

import { registerAppInfoIpc } from "./features/app-info/app-info.ipc";
import { rendererUrl } from "./renderer-url";

function createWindow() {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: {
      preload: join(import.meta.dirname, "preload.cjs"),
    },
  });

  window.once("ready-to-show", () => window.show());

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (event) => event.preventDefault());

  void window.loadURL(rendererUrl);
}

app.enableSandbox();

void app.whenReady().then(() => {
  registerAppInfoIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
