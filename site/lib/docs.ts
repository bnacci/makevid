import "server-only";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import type {Locale} from "next-intl";
import changelogData from "@/content/changelog.json";
import versionsData from "@/content/versions.json";
import es from "@/translations/es.json";
import ja from "@/translations/ja.json";
import ptBR from "@/translations/pt-BR.json";
import {route} from "./routes.generated";
import {repository} from "./site";
import {anchor, translate} from "./translate.mjs";

export interface Version {
  version: string;
  date: string | null;
  groups: {title: string; pages: {slug: string; title: string}[]}[];
}

/** Newest first, as scripts/sync.mjs writes them. */
export const versions: Version[] = versionsData;
export const latest = versions[0].version;

/** From the English text of a piece of the documentation to the one of each language. */
const dictionaries: Record<Locale, Record<string, string>> = {en: {}, "pt-BR": ptBR, es, ja};

/** A title of the documentation, in a language. */
export const say = (title: string, locale: Locale) => dictionaries[locale][title] ?? title;

/** The notes of each version, in a language. */
export const changelog = (locale: Locale): {version: string; body: string}[] =>
  changelogData.map(({version, body}) => ({version, body: translate(body, dictionaries[locale])}));

export const pagesOf = (version: Version) => version.groups.flatMap(group => group.pages);
export const findVersion = (name: string) => versions.find(({version}) => version === name);

/** `/docs/skills` is the current version; `/docs/0.1.0/skills`, an earlier one. */
export const docParams = (version: string, slug = "index") => ({
  path: [version !== latest && version, slug !== "index" && slug].filter(part => part !== false),
});
/** The address of a page inside the site, without the language, which the links add. */
export const docPath = (version: string, slug?: string, hash?: string) =>
  route("docs.$path", docParams(version, slug), {hash});

/** What the address of a documentation page asks for, or nothing if there is no such page. */
export function findPage(path: string[] = []) {
  const [first, ...others] = path;
  const named = first === undefined ? undefined : findVersion(first);
  const [slug = "index", ...rest] = named ? others : path;
  const version = named ?? versions[0];
  // The current version has one address only, without its number.
  if (rest.length || first === latest) return undefined;
  if (slug !== "index" && !pagesOf(version).some(page => page.slug === slug)) return undefined;
  return {version, slug};
}

export const readPage = (version: string, slug: string, locale: Locale) =>
  translate(
    readFileSync(join(process.cwd(), "content/docs", version, `${slug}.md`), "utf8"),
    dictionaries[locale],
  );

/** Where the text of a page is edited; the generated ones come from other files. */
export const sourceOf = (slug: string) =>
  ({index: "docs/README.md", "making-videos": "README.md", "video-json": "src/spec.js"})[slug] ??
  `docs/${slug}.md`;

/** A link written for GitHub, as an address of the site or, for the code, of the repository. */
export function resolveLink(href: string, version: string) {
  if (/^(https?:|mailto:|#)/.test(href)) return href;
  const [path, hash] = href.split("#");
  const slug = /^([\w-]+)\.md$/.exec(path)?.[1];
  // Stops the build: a link to a page that does not exist is a mistake in the documentation.
  if (slug && slug !== "README" && !pagesOf(findVersion(version)!).some(page => page.slug === slug))
    throw new Error(`${version}: link to ${href}, which is not a page`);
  if (slug) return docPath(version, slug === "README" ? "index" : slug, hash);
  if (path === "../README.md" && !hash) return docPath(version, "making-videos");
  if (path === "CHANGELOG.md" || path === "../CHANGELOG.md") return route("changelog");
  const ref = version === latest ? "main" : `v${version}`;
  return `${repository}/blob/${ref}/${path.replace(/^\.\.\//, "")}${hash ? `#${hash}` : ""}`;
}

const plain = (markdown: string) =>
  markdown
    .replace(/```\w*\n?/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\|[\s|:-]+\|$/gm, "")
    .replace(/ \{#[^}]+\}$/gm, "")
    .replace(/[*`>|\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The text cut at each heading of level 1 to 3. Headings inside code are not headings. */
export function sections(markdown: string) {
  const found: {level: number; title: string; id: string; text: string}[] = [];
  let code = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) code = !code;
    const heading = code ? null : /^(#{1,3}) (.+?)(?: \{#(.+)\})?$/.exec(line);
    if (heading) {
      const title = plain(heading[2]);
      found.push({level: heading[1].length, title, id: heading[3] ?? anchor(title), text: ""});
    } else if (found.length) found[found.length - 1].text += line + "\n";
  }
  return found.map(section => ({...section, text: plain(section.text)}));
}
