import type {routing} from "./routing";
import type messages from "../messages/en.json";

// With this, TypeScript knows the languages, and refuses a text that messages/en.json does not have.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
