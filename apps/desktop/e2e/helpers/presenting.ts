import type { ElectronApplication } from "@playwright/test";

type Route = "authoring" | "presenting";

export const showWindows = !!process.env["CI"];

export function presentingWindow(app: ElectronApplication) {
  return app.waitForEvent("window", {
    predicate: (page) => page.url().endsWith("#/presenting"),
  });
}

export function focusedUrls(app: ElectronApplication) {
  return app.evaluate(({ webContents }) =>
    webContents
      .getAllWebContents()
      .filter((page) => page.isFocused())
      .map((page) => page.getURL()),
  );
}

export async function breakCapture(app: ElectronApplication, route: Route) {
  const view = await pageViewUnder(app, route);
  const captures = await view.evaluateHandle((page) => {
    if (!page) throw new Error("No web page shows in this window");
    const counts = { refused: 0 };
    page.webContents.capturePage = () => {
      counts.refused += 1;
      return Promise.reject(new Error("UnknownVizError"));
    };
    return counts;
  });
  return async () => (await captures.jsonValue()).refused;
}

export async function pageUnder(app: ElectronApplication, route: Route) {
  const view = await pageViewUnder(app, route);
  return view.evaluate(async (page) => {
    if (!page) return null;
    const transform: unknown = await page.webContents.executeJavaScript(
      "document.documentElement.style.transform",
    );
    const file = page.webContents.getURL().split("/").at(-1);
    return { file, transform, place: page.getBounds() };
  });
}

export async function canPageRead(app: ElectronApplication, route: Route, url: string) {
  const view = await pageViewUnder(app, route);
  return view.evaluate(async (page, asked): Promise<unknown> => {
    const script = `fetch(${JSON.stringify(asked)}).then(({ ok }) => ok, () => false)`;
    return page?.webContents.executeJavaScript(script);
  }, url);
}

function pageViewUnder(app: ElectronApplication, route: Route) {
  return app.evaluateHandle(({ BaseWindow, WebContentsView }, name) => {
    for (const { contentView } of BaseWindow.getAllWindows()) {
      const [page, top] = contentView.children;
      if (!(page instanceof WebContentsView) || !(top instanceof WebContentsView)) continue;
      if (top.webContents.getURL().endsWith(`#/${name}`)) return page;
    }
    return null;
  }, route);
}
