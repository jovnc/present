import { createTranslator } from "use-intl/core";

import { locale, messages } from "#shared/i18n/messages";

export const t = createTranslator({ locale, messages });
