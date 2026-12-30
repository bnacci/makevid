import {notFound} from "next/navigation";
import {hasLocale, type Locale} from "next-intl";
import {setRequestLocale} from "next-intl/server";
import {routing} from "@/i18n/routing";

/** The language in the address of a page, for next-intl to use it while the page is generated. */
export async function localeOf(params: Promise<{lang: string}>): Promise<Locale> {
  const {lang} = await params;
  if (!hasLocale(routing.locales, lang)) notFound();
  setRequestLocale(lang);
  return lang;
}
