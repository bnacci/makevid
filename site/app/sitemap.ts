import type {MetadataRoute} from "next";
import {pagesOf, versions} from "@/lib/docs";
import {alternates, type Place} from "@/lib/metadata";

/** The landing page, the versions and the current documentation, in each language. */
export default function sitemap(): MetadataRoute.Sitemap {
  const [{version}] = versions;
  const slugs = ["index", ...pagesOf(versions[0]).map(page => page.slug)];
  const places: Place[] = ["home", "changelog", ...slugs.map(slug => ({version, slug}))];
  return places.flatMap(place => {
    const languages = alternates(place);
    return Object.values(languages).map(url => ({url, alternates: {languages}}));
  });
}
