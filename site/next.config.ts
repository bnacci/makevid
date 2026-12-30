import type {NextConfig} from "next";
import {basePath} from "./lib/site.ts";

const pages = ["/", "/docs", "/docs/:path+", "/changelog"];

/** Addresses without a language: the one chosen here before, then the browser's, then English. */
const language = pages.flatMap(source => {
  const to = (lang: string) => `/${lang}${source === "/" ? "" : source}`;
  const rule = (
    destination: string,
    has?: {type: "cookie" | "header"; key: string; value: string}[],
  ) => ({
    source,
    destination,
    permanent: false,
    ...(has && {has}),
  });
  return [
    rule(to("pt-BR"), [{type: "cookie", key: "makevid-language", value: "pt-BR"}]),
    rule(to("en"), [{type: "cookie", key: "makevid-language", value: "en"}]),
    rule(to("pt-BR"), [{type: "header", key: "accept-language", value: "pt.*"}]),
    rule(to("en")),
  ];
});

const config: NextConfig = {
  basePath,
  poweredByHeader: false,
  // The folder above has a lockfile of its own, of makevid.
  turbopack: {root: import.meta.dirname},
  redirects: async () => [
    // Without the site of triooo in front, the root has nothing.
    {source: "/", destination: basePath, basePath: false, permanent: false},
    ...language,
  ],
};

export default config;
