import { createTranslator } from "use-intl/core";

import config from "./en/config.json";
import menu from "./en/menu.json";
import presenting from "./en/presenting.json";

export const locale = "en";
export const messages = { ...presenting, ...menu, ...config };
export const t = createTranslator({ locale, messages });

declare module "use-intl" {
  interface AppConfig {
    Locale: typeof locale;
    Messages: typeof messages;
  }
}
