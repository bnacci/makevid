import {cn} from "cn";
import type {Metadata} from "next";
import {getFormatter, getTranslations} from "next-intl/server";
import {Markdown} from "@/components/markdown";
import {container, Section} from "@/components/section";
import {Badge} from "@/components/ui/badge";
import {buttonVariants} from "@/components/ui/button";
import {Link} from "@/i18n/navigation";
import {changelog, docPath, findVersion, latest} from "@/lib/docs";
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
  const small = cn(buttonVariants({variant: "outline", size: "sm"}));
  return (
    <>
      <div className={`${container} pt-36 pb-16 sm:pt-44 sm:pb-20`}>
        <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
          <h1 className="headline text-[clamp(2.6rem,6vw,4.75rem)]">{t("title")}</h1>
          <div>
            <p className="text-lg leading-relaxed text-pretty text-muted-foreground">{t("text")}</p>
            <nav aria-label={t("versions")} className="mt-5 flex flex-wrap gap-2">
              {notes.map(({version}) => (
                <a key={version} href={`#${version}`} className={small}>
                  {version}
                </a>
              ))}
            </nav>
          </div>
        </div>
      </div>
      <Section tone="white" className="py-16 sm:py-24">
        <div className={`${container} grid gap-20`}>
          {notes.map(({version, body}) => {
            const known = findVersion(version);
            return (
              <article
                key={version}
                aria-labelledby={version}
                className="grid gap-x-14 gap-y-6 not-first:border-t not-first:pt-20 lg:grid-cols-[240px_minmax(0,1fr)]"
              >
                <header className="self-start lg:sticky lg:top-28">
                  <h2 id={version} className="text-3xl font-medium tracking-tight">
                    {version}
                  </h2>
                  {known?.date && (
                    <time
                      dateTime={known.date}
                      className="mt-1 block text-sm text-muted-foreground"
                    >
                      {format.dateTime(new Date(known.date), {dateStyle: "long"})}
                    </time>
                  )}
                  {version === latest && (
                    <Badge className="mt-3 bg-brand-soft text-brand">{t("latest")}</Badge>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {known && (
                      <Link className={small} href={docPath(version)}>
                        {t("docs")}
                      </Link>
                    )}
                    {known?.date && (
                      <>
                        <a className={small} href={`${repository}/tree/v${version}`}>
                          {t("code")}
                        </a>
                        <a className={small} href={`${npm}/v/${version}`}>
                          npm
                        </a>
                      </>
                    )}
                  </div>
                </header>
                <div className="max-w-[72ch] min-w-0">
                  <Markdown text={body} version={version} />
                </div>
              </article>
            );
          })}
        </div>
      </Section>
    </>
  );
}
