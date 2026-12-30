import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {Contents} from "@/components/docs-nav";
import {Markdown} from "@/components/markdown";
import {changelog, docPath, findVersion} from "@/lib/docs";
import {isLang, metadata, npm, repository} from "@/lib/site";
import {words} from "@/lib/words";

type Props = {params: Promise<{lang: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {lang} = await params;
  if (!isLang(lang)) return {};
  const {title, text} = words[lang].changelog;
  return metadata(lang, "/changelog", `${title} · makevid`, text);
}

export default async function ChangelogPage({params}: Props) {
  const {lang} = await params;
  if (!isLang(lang)) notFound();
  const t = words[lang].changelog;
  const day = new Intl.DateTimeFormat(lang, {dateStyle: "long", timeZone: "UTC"});
  return (
    <div className="page changelog">
      <header>
        <h1>{t.title}</h1>
        <p>{t.text}</p>
      </header>
      <Contents
        label={t.versions}
        headings={changelog.map(({version}) => ({id: version, title: version, level: 2}))}
      />
      <div>
        {changelog.map(({version, body}) => {
          const known = findVersion(version);
          return (
            <section key={version} aria-labelledby={version}>
              <div className="release">
                <h2 id={version}>{version}</h2>
                {known?.date && (
                  <time dateTime={known.date}>{day.format(new Date(known.date))}</time>
                )}
                {known && <Link href={`/${lang}${docPath(version)}`}>{t.docs}</Link>}
                {known?.date && (
                  <>
                    <a href={`${repository}/tree/v${version}`}>{t.code}</a>
                    <a href={`${npm}/v/${version}`}>npm</a>
                  </>
                )}
              </div>
              <Markdown text={body} version={version} lang={lang} words={words[lang]} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
