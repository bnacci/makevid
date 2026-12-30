import type {MetadataRoute} from "next";
import {docPath, pagesOf, versions} from "@/lib/docs";
import {basePath, languages, origin} from "@/lib/site";

/** The landing page, the versions and the current documentation, in each language. */
export default function sitemap(): MetadataRoute.Sitemap {
  const {version} = versions[0];
  const docs = pagesOf(versions[0]).map(({slug}) => docPath(version, slug));
  return ["", "/changelog", "/docs", ...docs].flatMap(path =>
    languages.map(lang => ({url: `${origin}${basePath}/${lang}${path}`})),
  );
}
