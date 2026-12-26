import { createTranslator } from "use-intl/core";

import menu from "./en/menu.json";
import presentationFile from "./en/presentation-file.json";
import presenting from "./en/presenting.json";

export const locale = "en";
export const messages = { ...presenting, ...menu, ...presentationFile };
export const t = createTranslator({ locale, messages });
