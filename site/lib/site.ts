import type {Metadata} from "next";

/** Where the site lives, inside www.triooo.com.br. */
export const basePath = "/makevid";
export const origin = "https://www.triooo.com.br";
export const repository = "https://github.com/bnacci/makevid";
export const npm = "https://www.npmjs.com/package/@triooo/makevid";
export const install = "npm install -g @triooo/makevid && makevid install";

export const languages = ["en", "pt-BR"] as const;
export type Lang = (typeof languages)[number];
export const isLang = (value: string): value is Lang => languages.includes(value as Lang);

/** A file of public/. Next.js adds the base path to links, but not to these. */
export const file = (path: string) => `${basePath}${path}`;

/** Title, description, addresses in each language and the picture of a page. */
export function metadata(
  lang: Lang,
  path: string,
  title: string,
  description: string,
  canonical = path,
): Metadata {
  const url = (code: string) => `${origin}${basePath}/${code}${canonical}`;
  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: {
      canonical: url(lang),
      languages: {
        ...Object.fromEntries(languages.map(code => [code, url(code)])),
        "x-default": url("en"),
      },
    },
    openGraph: {
      title,
      description,
      url: url(lang),
      siteName: "makevid",
      locale: lang.replace("-", "_"),
      images: [{url: `${origin}${file("/og.png")}`, width: 1200, height: 630}],
    },
    twitter: {card: "summary_large_image"},
  };
}
