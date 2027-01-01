import { createTranslator } from "use-intl/core";

import authoring from "./en/authoring.json";
import config from "./en/config.json";
import figure from "./en/figure.json";
import menu from "./en/menu.json";
import openFile from "./en/open-file.json";
import pages from "./en/pages.json";
import presenting from "./en/presenting.json";
import settings from "./en/settings.json";

export const locale = "en";
export const messages = {
  ...presenting,
  ...menu,
  ...config,
  ...authoring,
  ...figure,
  ...openFile,
  ...pages,
  ...settings,
};
export const t = createTranslator({ locale, messages });

declare module "use-intl" {
  interface AppConfig {
    Locale: typeof locale;
    Messages: typeof messages;
  }
}
