import {
  AppWindow,
  ArrowRight,
  Clapperboard,
  Globe,
  Monitor,
  Smartphone,
  TabletSmartphone,
} from "lucide-react";
import {cn} from "cn";
import type {Metadata} from "next";
import {getTranslations} from "next-intl/server";
import {Change} from "@/components/change";
import {Code} from "@/components/code";
import {CopyButton} from "@/components/controls";
import {Player} from "@/components/player";
import {ArrowLink, container, Section, SectionTitle} from "@/components/section";
import {Steps} from "@/components/steps";
import {Badge} from "@/components/ui/badge";
import {buttonVariants} from "@/components/ui/button";
import demo from "@/content/demo.json";
import {Link} from "@/i18n/navigation";
import {docPath, latest} from "@/lib/docs";
import {route} from "@/lib/routes.generated";
import {localeOf} from "@/lib/locale";
import {metadata} from "@/lib/metadata";
import {install} from "@/lib/site";
import {words} from "@/lib/text";

type Props = {params: Promise<{lang: string}>};

/** From the table in docs/README.md: name, page of the documentation. */
const TESTED = [
  ["Claude Code", "claude-code"],
  ["Codex", "codex"],
  ["Gemini CLI", "gemini-cli"],
  ["OpenCode", "opencode"],
];
const BY_FILES = [
  ["Claude Desktop", "claude-desktop"],
  ["Cursor", "cursor"],
  ["VS Code", "vscode"],
  ["Windsurf", "windsurf"],
  ["Cline", "cline"],
  ["Roo Code", "mcp"],
];

const FILMS = [
  ["web", Globe],
  ["electron", AppWindow],
  ["android", TabletSmartphone],
  ["iphone", Smartphone],
  ["desktop", Monitor],
  ["other", Clapperboard],
] as const;

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const lang = await localeOf(params);
  const t = await getTranslations("site");
  return metadata(lang, "home", t("title"), t("description"));
}

export default async function Home({params}: Props) {
  const lang = await localeOf(params);
  const t = await getTranslations();
  const {seconds, scenes, wave} = demo[lang];
  // The scene that the other steps film and take apart, as it is in the file of that video.
  const script = JSON.stringify(scenes[2].source, null, 2).replace(
    /\[\s+([\d,\s]+?)\s+\]/g,
    (_, numbers: string) => `[${numbers.replace(/\s+/g, " ")}]`,
  );
  const doc = (slug: string, hash?: string) => docPath(latest, slug, hash);
  const command = (
    <div className="flex w-fit max-w-full items-center gap-2 rounded-3xl bg-white/6 py-1.5 pr-1.5 pl-5 ring-1 ring-white/12 ring-inset">
      <code className="py-2 font-mono text-[13.5px] wrap-anywhere">{install}</code>
      <CopyButton text={install} label={t("hero.copy")} done={t("hero.copied")} />
    </div>
  );
  const agents = (names: string[][]) => (
    <ul className="flex flex-wrap gap-2">
      {names.map(([name, slug]) => (
        <li key={name}>
          <Link
            href={doc(slug)}
            className={cn(buttonVariants({variant: "outline"}), "text-[15px]")}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <Section tone="dark" className="pt-28 pb-16 sm:pt-32 sm:pb-24">
        <Player
          seconds={seconds}
          scenes={scenes.map(({name, from, to, clicks}) => ({name, from, to, clicks}))}
          wave={wave}
        >
          <Link
            href={route("changelog")}
            className="group/news inline-flex items-center gap-3 rounded-full bg-white/6 py-1.5 pr-4 pl-1.5 text-sm text-foreground/80 ring-1 ring-white/12 transition-colors ring-inset hover:bg-white/10"
          >
            <Badge>{latest}</Badge>
            {t("hero.news", {version: latest})}
            <ArrowRight
              className="size-3.5 text-muted-foreground transition-transform group-hover/news:translate-x-0.5"
              aria-hidden
            />
          </Link>
          <h1 className="hero-title display mt-8 max-w-[9em]">
            {words(t("hero.title")).map((word, i) => (
              <span key={i} style={{animationDelay: `${i * 70}ms`}}>
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
            {t("hero.text")}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {command}
            <ArrowLink href={doc("getting-started")} variant="outline" size="lg">
              {t("hero.start")}
            </ArrowLink>
          </div>
          <p className="mt-5 text-[13px] text-muted-foreground">{t("hero.note")}</p>
        </Player>
      </Section>
      <Steps script={<Code code={script} language="json" />} />
      <Change />
      <Section className="py-24 sm:py-36">
        <div className={container}>
          <SectionTitle title={t("films.title")} />
          <dl className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FILMS.map(([kind, Icon]) => (
              <div key={kind} className="arrive rounded-3xl bg-card p-6 ring-1 ring-foreground/6">
                <dt className="font-medium">
                  <span className="mb-10 grid size-11 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-xl tracking-tight">{t(`films.rows.${kind}.name`)}</span>
                </dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">
                  {t(`films.rows.${kind}.how`)}
                </dd>
              </div>
            ))}
          </dl>
          <ArrowLink className="mt-10" href={doc("making-videos", "what-can-be-filmed")}>
            {t("films.more")}
          </ArrowLink>
        </div>
      </Section>
      <Section tone="white" className="py-24 sm:py-36">
        <div className={`${container} grid gap-x-18 gap-y-14 lg:grid-cols-2`}>
          <div>
            <SectionTitle title={t("agents.title")} text={t("agents.text")} />
            <ArrowLink className="mt-8" href={doc("index", "compatibility")}>
              {t("agents.more")}
            </ArrowLink>
          </div>
          <div className="grid content-start gap-10 lg:pt-3">
            {[
              {title: t("agents.tested"), names: TESTED},
              {title: t("agents.files"), names: BY_FILES},
            ].map(({title, names}) => (
              <div key={title} className="border-t pt-6">
                <h3 className="mb-4 text-[15px] text-muted-foreground">{title}</h3>
                {agents(names)}
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Section tone="dark" className="py-24 sm:py-36">
        <div className={container}>
          <SectionTitle className="max-w-3xl" title={t("local.title")} text={t("local.text")} />
          <div className="mt-10 flex flex-wrap items-center gap-3">
            {command}
            <ArrowLink href={doc("privacy")} variant="outline" size="lg">
              {t("local.more")}
            </ArrowLink>
          </div>
        </div>
      </Section>
    </>
  );
}
