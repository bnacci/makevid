import {docPath, findVersion, pagesOf, readPage, sections, versions} from "@/lib/docs";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => versions.map(({version}) => ({file: `${version}.json`}));

/** What the search looks at: every section of every page of one version. */
export async function GET(_: Request, {params}: {params: Promise<{file: string}>}) {
  const version = findVersion((await params).file.replace(/\.json$/, ""))!;
  const pages = [{slug: "index", title: "Overview"}, ...pagesOf(version)];
  return Response.json(
    pages.flatMap(page =>
      sections(readPage(version.version, page.slug)).map(({level, title, id, text}) => ({
        page: page.title,
        title: level === 1 ? page.title : title,
        path: docPath(version.version, page.slug, level === 1 ? "" : `#${id}`),
        text,
      })),
    ),
  );
}
