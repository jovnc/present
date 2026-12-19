import { join } from "node:path";
import { pathToFileURL } from "node:url";

export const rendererUrl =
  MAIN_WINDOW_VITE_DEV_SERVER_URL ||
  pathToFileURL(join(import.meta.dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`)).href;
