import type {Metadata} from "next";
import type {Locale} from "next-intl";
import {docParams} from "./docs";
import {type RouteLocale, route} from "./routes.generated";
import {file, origin} from "./site";

/** A page of the site: the landing page, the changelog, or a page of a version of the docs. */
export type Place = "home" | "changelog" | {version: string; slug: string};

/** The public address of a page in a language. */
export const address = (place: Place, locale: RouteLocale) =>
  typeof place === "string"
    ? route.canonical(place, {}, {locale})
    : route.canonical("docs.$path", docParams(place.version, place.slug), {locale});

/** The public addresses of a page in every language. */
export const alternates = (place: Place) =>
  Object.fromEntries(route.locales().map(locale => [locale, address(place, locale)]));

/** Title, description, addresses in each language and the picture of a page. */
export function metadata(
  locale: Locale,
  place: Place,
  title: string,
  description: string,
): Metadata {
  const url = address(place, locale);
  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: {
      canonical: url,
      languages: {...alternates(place), "x-default": address(place, "en")},
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "makevid",
      locale: locale.replace("-", "_"),
      images: [{url: `${origin}${file("/og.png")}`, width: 1200, height: 630}],
    },
    twitter: {card: "summary_large_image"},
  };
}
