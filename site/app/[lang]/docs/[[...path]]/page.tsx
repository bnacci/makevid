import {ArrowLeft, ArrowRight, ArrowUpRight} from "lucide-react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getTranslations} from "next-intl/server";
import {Contents, DocsSearch, VersionSelect} from "@/components/docs-nav";
import {Markdown} from "@/components/markdown";
import {Link} from "@/i18n/navigation";
import {shorten} from "@/lib/text";
import {
  docParams,
  docPath,
  findPage,
  findVersion,
  latest,
  pagesOf,
  readPage,
  say,
  sections,
  sourceOf,
  versions,
} from "@/lib/docs";
import {localeOf} from "@/lib/locale";
import {metadata} from "@/lib/metadata";
import {route} from "@/lib/routes.generated";
import {repository} from "@/lib/site";

type Props = {params: Promise<{lang: string; path?: string[]}>};

export const generateStaticParams = () =>
  versions.flatMap(version =>
    ["index", ...pagesOf(version).map(page => page.slug)].map(slug =>
      docParams(version.version, slug),
    ),
  );

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const lang = await localeOf(params);
  const page = findPage((await params).path);
  if (!page) return {};
  const {version, slug} = page;
  const [first, second] = sections(readPage(version.version, slug, lang));
  const about = first.text || second?.text || "";
  const inLatest = pagesOf(findVersion(latest)!).some(other => other.slug === slug);
  return metadata(
    lang,
    // Old versions point to the page as it is now, for search engines to show that one.
    {version: inLatest || slug === "index" ? latest : version.version, slug},
    `${first.title} · makevid${version.version === latest ? "" : ` ${version.version}`}`,
    shorten(about, 155),
  );
}

export default async function DocsPage({params}: Props) {
  const lang = await localeOf(params);
  const page = findPage((await params).path);
  if (!page) notFound();
  const {
    version: {version, groups},
    slug,
  } = page;
  const t = await getTranslations("docs");
  const markdown = readPage(version, slug, lang);
  const headings = sections(markdown).filter(({level}) => level > 1);
  const all = [
    {slug: "index", title: t("home")},
    ...groups.flatMap(group =>
      group.pages.map(other => ({...other, title: say(other.title, lang)})),
    ),
  ];
  const place = all.findIndex(other => other.slug === slug);
  const [previous, next] = [all[place - 1], all[place + 1]];
  const to = (other: string, name = version) => docPath(name, other);
  const item = (other: {slug: string; title: string}) => (
    <Link
      key={other.slug}
      href={to(other.slug)}
      aria-current={other.slug === slug ? "page" : undefined}
    >
      {other.title}
    </Link>
  );
  const list = (
    <>
      {item(all[0])}
      {groups.map(group => (
        <div key={group.title}>
          <p>{say(group.title, lang)}</p>
          {group.pages.map(other => item(all.find(({slug}) => slug === other.slug)!))}
        </div>
      ))}
    </>
  );
  return (
    <div className="page docs">
      <aside className="sidebar">
        <DocsSearch key={version} version={version} />
        <VersionSelect
          label={t("version")}
          value={version}
          options={versions.map(other => ({
            version: other.version,
            label: other.version === latest ? `${other.version} (${t("current")})` : other.version,
            href: to(pagesOf(other).some(p => p.slug === slug) ? slug : "index", other.version),
          }))}
        />
        <nav className="pages wide" aria-label={t("pages")}>
          {list}
        </nav>
        <details className="pages narrow" key={`${version}/${slug}`}>
          <summary>{all[place].title}</summary>
          {list}
        </details>
      </aside>
      <article>
        {version !== latest && (
          <p className="notice">
            {t("old", {version})}{" "}
            <Link href={to(slug, latest)}>{t("toLatest", {version: latest})}</Link>
          </p>
        )}
        <Markdown text={markdown} version={version} />
        <p className="after">
          {version === latest && (
            <a href={`${repository}/edit/main/${sourceOf(slug)}`}>
              {t("edit")}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
          {version === latest && lang !== "en" && (
            <a href={`${repository}/edit/main/site/translations/${lang}.json`}>
              {t("translation")}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
          <Link href={route("changelog", {}, {hash: version})}>{t("changes")}</Link>
        </p>
        <nav className="pager">
          {previous && (
            <Link href={to(previous.slug)} rel="prev">
              <ArrowLeft size={18} aria-hidden />
              <span>
                <small>{t("previous")}</small>
                {previous.title}
              </span>
            </Link>
          )}
          {next && (
            <Link href={to(next.slug)} rel="next">
              <span>
                <small>{t("next")}</small>
                {next.title}
              </span>
              <ArrowRight size={18} aria-hidden />
            </Link>
          )}
        </nav>
      </article>
      {headings.length > 1 && <Contents key={slug} label={t("contents")} headings={headings} />}
    </div>
  );
}
