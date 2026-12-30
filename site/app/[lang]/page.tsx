import {ArrowRight} from "lucide-react";
import type {Metadata} from "next";
import {getTranslations} from "next-intl/server";
import {Change} from "@/components/change";
import {Code} from "@/components/code";
import {CopyButton} from "@/components/controls";
import {Player} from "@/components/player";
import {Steps} from "@/components/steps";
import demo from "@/content/demo.json";
import {Link} from "@/i18n/navigation";
import {docPath, latest} from "@/lib/docs";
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

const FILMS = ["web", "electron", "android", "iphone", "desktop", "other"] as const;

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
  const more = (href: string, text: string) => (
    <Link className="link" href={href}>
      {text}
      <ArrowRight size={16} aria-hidden />
    </Link>
  );
  const command = (
    <div className="command">
      <code>{install}</code>
      <CopyButton text={install} label={t("hero.copy")} done={t("hero.copied")} />
    </div>
  );
  const agents = (names: string[][]) => (
    <ul>
      {names.map(([name, slug]) => (
        <li key={name}>
          <Link href={doc(slug)}>{name}</Link>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <Player
        seconds={seconds}
        scenes={scenes.map(({name, from, to, clicks}) => ({name, from, to, clicks}))}
        wave={wave}
      >
        <h1>
          {words(t("hero.title")).map((word, i) => (
            <span key={i} style={{animationDelay: `${i * 70}ms`}}>
              {word}
            </span>
          ))}
        </h1>
        <p>{t("hero.text")}</p>
        {command}
        <p className="small">{t("hero.note")}</p>
        {more(doc("getting-started"), t("hero.start"))}
      </Player>
      <Steps script={<Code code={script} language="json" />} />
      <Change />
      <section className="films page">
        <h2>{t("films.title")}</h2>
        <dl>
          {FILMS.map(kind => (
            <div key={kind}>
              <dt>{t(`films.rows.${kind}.name`)}</dt>
              <dd>{t(`films.rows.${kind}.how`)}</dd>
            </div>
          ))}
        </dl>
        {more(doc("making-videos", "what-can-be-filmed"), t("films.more"))}
      </section>
      <section className="agents page">
        <div>
          <h2>{t("agents.title")}</h2>
          <p>{t("agents.text")}</p>
          {more(doc("index", "compatibility"), t("agents.more"))}
        </div>
        <div>
          <h3>{t("agents.tested")}</h3>
          {agents(TESTED)}
          <h3>{t("agents.files")}</h3>
          {agents(BY_FILES)}
        </div>
      </section>
      <section className="local">
        <div className="page">
          <h2>{t("local.title")}</h2>
          <p>{t("local.text")}</p>
          {more(doc("privacy"), t("local.more"))}
          {command}
        </div>
      </section>
    </>
  );
}
