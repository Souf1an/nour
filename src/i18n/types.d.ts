import type { Locale } from "./locales";
import type messages from "../messages/en.json";

// Typed translation keys: t("header.cart") autocompletes, typos fail typecheck.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
