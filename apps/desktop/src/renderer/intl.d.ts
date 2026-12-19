import type { locale, messages } from "#shared/i18n/messages";

declare module "use-intl" {
  interface AppConfig {
    Locale: typeof locale;
    Messages: typeof messages;
  }
}
