import {defineRouting} from "next-intl/routing";

/** The languages of the site. The documentation is written in the first one, English. */
export const routing = defineRouting({
  locales: ["en", "pt-BR", "es", "ja"],
  defaultLocale: "en",
  // An address without a language goes to the one chosen here before, then to the browser's.
  localeCookie: {name: "makevid-language", maxAge: 60 * 60 * 24 * 365},
  // Each page already has them in its metadata, with the address of www.triooo.com.br.
  alternateLinks: false,
});
