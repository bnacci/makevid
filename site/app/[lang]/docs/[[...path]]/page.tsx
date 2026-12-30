import {ArrowLeft, ArrowRight, ArrowUpRight} from "lucide-react";
import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {Contents, DocsSearch, VersionSelect} from "@/components/docs-nav";
import {Markdown} from "@/components/markdown";
import {
  docPath,
  findPage,
  findVersion,
  latest,
  pagesOf,
  readPage,
  sections,
  sourceOf,
  versions,
} from "@/lib/docs";
import {isLang, metadata, repository} from "@/lib/site";
import {words} from "@/lib/words";

type Props = {params: Promise<{lang: string; path?: string[]}>};

export const generateStaticParams = () =>
  versions.flatMap(version =>
    ["index", ...pagesOf(version).map(page => page.slug)].map(slug => ({
      path: docPath(version.version, slug).split("/").slice(2),
    })),
  );

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {lang, path} = await params;
  const page = findPage(path);
  if (!isLang(lang) || !page) return {};
  const {version, slug} = page;
  const [first, second] = sections(readPage(version.version, slug));
  const about = first.text || second?.text || "";
  const inLatest = pagesOf(findVersion(latest)!).some(other => other.slug === slug);
  return metadata(
    lang,
    docPath(version.version, slug),
    `${first.title} · makevid${version.version === latest ? "" : ` ${version.version}`}`,
    about.length > 155 ? `${about.slice(0, about.lastIndexOf(" ", 155))}…` : about,
    // Old versions point to the page as it is now, for search engines to show that one.
    docPath(inLatest || slug === "index" ? latest : version.version, slug),
  );
}

export default async function DocsPage({params}: Props) {
  const {lang, path} = await params;
  const page = findPage(path);
  if (!isLang(lang) || !page) notFound();
  const {
    version: {version, groups},
    slug,
  } = page;
  const t = words[lang].docs;
  const markdown = readPage(version, slug);
  const headings = sections(markdown).filter(({level}) => level > 1);
  const all = [{slug: "index", title: t.home}, ...groups.flatMap(group => group.pages)];
  const place = all.findIndex(other => other.slug === slug);
  const [previous, next] = [all[place - 1], all[place + 1]];
  const to = (other: string, name = version) => `/${lang}${docPath(name, other)}`;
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
          <p>{t.groups[group.title] ?? group.title}</p>
          {group.pages.map(item)}
        </div>
      ))}
    </>
  );
  return (
    <div className="page docs">
      <aside className="sidebar">
        <DocsSearch key={version} lang={lang} version={version} words={words[lang].search} />
        <VersionSelect
          label={t.version}
          value={version}
          options={versions.map(other => ({
            version: other.version,
            label: other.version === latest ? `${other.version} (${t.current})` : other.version,
            href: to(pagesOf(other).some(p => p.slug === slug) ? slug : "index", other.version),
          }))}
        />
        <nav className="pages wide" aria-label={t.pages}>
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
            {t.old(version)}{" "}
            <Link href={to(slug, latest).replace(/\/index$/, "")}>{t.toLatest(latest)}</Link>
          </p>
        )}
        {t.english && slug === "index" && <p className="notice">{t.english}</p>}
        <Markdown text={markdown} version={version} lang={lang} words={words[lang]} />
        <p className="after">
          {version === latest && (
            <a href={`${repository}/edit/main/${sourceOf(slug)}`}>
              {t.edit}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
          <Link href={`/${lang}/changelog#${version}`}>{t.changes}</Link>
        </p>
        <nav className="pager">
          {previous && (
            <Link href={to(previous.slug)} rel="prev">
              <ArrowLeft size={18} aria-hidden />
              <span>
                <small>{t.previous}</small>
                {previous.title}
              </span>
            </Link>
          )}
          {next && (
            <Link href={to(next.slug)} rel="next">
              <span>
                <small>{t.next}</small>
                {next.title}
              </span>
              <ArrowRight size={18} aria-hidden />
            </Link>
          )}
        </nav>
      </article>
      {headings.length > 1 && <Contents key={slug} label={t.contents} headings={headings} />}
    </div>
  );
}
