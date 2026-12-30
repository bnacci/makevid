import type {Metadata} from "next";
import {getFormatter, getTranslations} from "next-intl/server";
import {Contents} from "@/components/docs-nav";
import {Markdown} from "@/components/markdown";
import {Link} from "@/i18n/navigation";
import {changelog, docPath, findVersion} from "@/lib/docs";
import {localeOf} from "@/lib/locale";
import {metadata} from "@/lib/metadata";
import {npm, repository} from "@/lib/site";

type Props = {params: Promise<{lang: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const lang = await localeOf(params);
  const t = await getTranslations("changelog");
  return metadata(lang, "changelog", `${t("title")} · makevid`, t("text"));
}

export default async function ChangelogPage({params}: Props) {
  const lang = await localeOf(params);
  const t = await getTranslations("changelog");
  const format = await getFormatter();
  const notes = changelog(lang);
  return (
    <div className="page changelog">
      <header>
        <h1>{t("title")}</h1>
        <p>{t("text")}</p>
      </header>
      <Contents
        label={t("versions")}
        headings={notes.map(({version}) => ({id: version, title: version, level: 2}))}
      />
      <div>
        {notes.map(({version, body}) => {
          const known = findVersion(version);
          return (
            <section key={version} aria-labelledby={version}>
              <div className="release">
                <h2 id={version}>{version}</h2>
                {known?.date && (
                  <time dateTime={known.date}>
                    {format.dateTime(new Date(known.date), {dateStyle: "long"})}
                  </time>
                )}
                {known && <Link href={docPath(version)}>{t("docs")}</Link>}
                {known?.date && (
                  <>
                    <a href={`${repository}/tree/v${version}`}>{t("code")}</a>
                    <a href={`${npm}/v/${version}`}>npm</a>
                  </>
                )}
              </div>
              <Markdown text={body} version={version} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
