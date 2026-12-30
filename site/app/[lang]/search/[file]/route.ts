import {hasLocale} from "next-intl";
import {routing} from "@/i18n/routing";
import {docPath, findVersion, pagesOf, readPage, say, sections, versions} from "@/lib/docs";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  routing.locales.flatMap(lang => versions.map(({version}) => ({lang, file: `${version}.json`})));

/** What the search looks at: every section of every page of one version, in one language. */
export async function GET(_: Request, {params}: {params: Promise<{lang: string; file: string}>}) {
  const {lang, file} = await params;
  const version = findVersion(file.replace(/\.json$/, ""));
  if (!hasLocale(routing.locales, lang) || !version) return new Response(null, {status: 404});
  const {home} = (await import(`@/messages/${lang}.json`)).default.docs;
  const pages = [{slug: "index", title: home}, ...pagesOf(version)];
  return Response.json(
    pages.flatMap(page =>
      sections(readPage(version.version, page.slug, lang)).map(({level, title, id, text}) => {
        const name = say(page.title, lang);
        return {
          page: name,
          title: level === 1 ? name : title,
          path: docPath(version.version, page.slug, level === 1 ? undefined : id),
          text,
        };
      }),
    ),
  );
}
