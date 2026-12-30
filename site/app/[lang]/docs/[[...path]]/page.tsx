import {cn} from "cn";
import {ArrowLeft, ArrowRight, ArrowUpRight, History} from "lucide-react";
import type {Metadata} from "next";
import {notFound} from "next/navigation";
import {getTranslations} from "next-intl/server";
import {Contents, DocsNav, DocsSearch, VersionSelect} from "@/components/docs-nav";
import {Markdown} from "@/components/markdown";
import {container} from "@/components/section";
import {Alert, AlertDescription} from "@/components/ui/alert";
import {buttonVariants} from "@/components/ui/button";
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
  const entry = (other: {slug: string; title: string}) => ({
    title: other.title,
    href: to(other.slug),
  });
  const pages = [
    {title: "", pages: [entry(all[0])]},
    ...groups.map(group => ({
      title: say(group.title, lang),
      pages: group.pages.map(other => entry(all.find(({slug}) => slug === other.slug)!)),
    })),
  ];
  const small = cn(buttonVariants({variant: "outline", size: "sm"}), "text-muted-foreground");
  const card =
    "group/card flex items-center gap-4 rounded-3xl bg-card p-5 font-medium ring-1 ring-foreground/8 transition-shadow hover:shadow-[0_14px_40px_-18px_rgb(10_13_24/0.35)] [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";
  return (
    <div
      className={cn(
        container,
        "grid gap-x-14 pt-(--header) max-lg:gap-y-10 lg:grid-cols-[240px_minmax(0,1fr)] xl:max-w-340 xl:grid-cols-[240px_minmax(0,1fr)_200px]",
      )}
    >
      <DocsNav groups={pages} now={to(slug)}>
        <DocsSearch key={version} version={version} />
        <VersionSelect
          value={version}
          options={versions.map(other => ({
            version: other.version,
            current: other.version === latest,
            href: to(pagesOf(other).some(p => p.slug === slug) ? slug : "index", other.version),
          }))}
        />
      </DocsNav>
      <article className="max-w-190 min-w-0 pb-24 lg:pt-7">
        {version !== latest && (
          <Alert role="note" className="mb-8 rounded-2xl px-4 py-3.5">
            <History aria-hidden />
            <AlertDescription className="text-[15px]">
              {t("old", {version})}{" "}
              <Link href={to(slug, latest)}>{t("toLatest", {version: latest})}</Link>
            </AlertDescription>
          </Alert>
        )}
        <Markdown text={markdown} version={version} />
        <p className="mt-16 flex flex-wrap gap-2">
          {version === latest && (
            <a className={small} href={`${repository}/edit/main/${sourceOf(slug)}`}>
              {t("edit")}
              <ArrowUpRight aria-hidden />
            </a>
          )}
          {version === latest && lang !== "en" && (
            <a className={small} href={`${repository}/edit/main/site/translations/${lang}.json`}>
              {t("translation")}
              <ArrowUpRight aria-hidden />
            </a>
          )}
          <Link className={small} href={route("changelog", {}, {hash: version})}>
            {t("changes")}
          </Link>
        </p>
        <nav className="mt-6 grid gap-3 sm:grid-cols-2">
          {previous && (
            <Link href={to(previous.slug)} rel="prev" className={card}>
              <ArrowLeft aria-hidden />
              <span>
                <small className="block font-normal text-muted-foreground">{t("previous")}</small>
                {previous.title}
              </span>
            </Link>
          )}
          {next && (
            <Link
              href={to(next.slug)}
              rel="next"
              className={cn(card, "justify-end text-right sm:col-start-2")}
            >
              <span>
                <small className="block font-normal text-muted-foreground">{t("next")}</small>
                {next.title}
              </span>
              <ArrowRight aria-hidden />
            </Link>
          )}
        </nav>
      </article>
      {headings.length > 1 && <Contents key={slug} headings={headings} />}
    </div>
  );
}
