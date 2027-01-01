import type { ElectronApplication } from "@playwright/test";

export function presentingWindow(app: ElectronApplication) {
  return app.waitForEvent("window", {
    predicate: (page) => page.url().endsWith("#/presenting"),
  });
}

export function presentedUrls(app: ElectronApplication) {
  return app.evaluate(({ webContents }) =>
    webContents.getAllWebContents().map((page) => page.getURL()),
  );
}

export function focusedUrls(app: ElectronApplication) {
  return app.evaluate(({ webContents }) =>
    webContents
      .getAllWebContents()
      .filter((page) => page.isFocused())
      .map((page) => page.getURL()),
  );
}

export function canCapture(app: ElectronApplication, name: string) {
  return app.evaluate(async ({ webContents }, file) => {
    const page = webContents.getAllWebContents().find((each) => each.getURL().endsWith(file));
    const image = await page?.capturePage().catch(() => null);
    return image?.isEmpty() === false;
  }, name);
}

export function breakCapture(app: ElectronApplication, name: string) {
  return app.evaluate(({ webContents }, file) => {
    const page = webContents.getAllWebContents().find((each) => each.getURL().endsWith(file));
    if (page) page.capturePage = () => Promise.reject(new Error("UnknownVizError"));
  }, name);
}

export function transformOf(app: ElectronApplication, name: string) {
  return app.evaluate(async ({ webContents }, file): Promise<unknown> => {
    const page = webContents.getAllWebContents().find((each) => each.getURL().endsWith(file));
    return page?.executeJavaScript("document.documentElement.style.transform") ?? null;
  }, name);
}

export function pageUnder(app: ElectronApplication, route: "authoring" | "presenting") {
  return app.evaluate(async ({ BaseWindow, WebContentsView }, name) => {
    for (const { contentView } of BaseWindow.getAllWindows()) {
      const [page, top] = contentView.children;
      if (!(page instanceof WebContentsView) || !(top instanceof WebContentsView)) continue;
      if (!top.webContents.getURL().endsWith(`#/${name}`)) continue;
      const transform: unknown = await page.webContents.executeJavaScript(
        "document.documentElement.style.transform",
      );
      const file = page.webContents.getURL().split("/").at(-1);
      return { file, transform, place: page.getBounds() };
    }
    return null;
  }, route);
}
