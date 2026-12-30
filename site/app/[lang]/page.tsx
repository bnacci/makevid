import {ArrowRight} from "lucide-react";
import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {Change} from "@/components/change";
import {Code} from "@/components/code";
import {CopyButton} from "@/components/controls";
import {Player} from "@/components/player";
import {Steps} from "@/components/steps";
import demo from "@/content/demo.json";
import {install, isLang, metadata} from "@/lib/site";
import {words} from "@/lib/words";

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

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {lang} = await params;
  return isLang(lang) ? metadata(lang, "", words[lang].title, words[lang].description) : {};
}

export default async function Home({params}: Props) {
  const {lang} = await params;
  if (!isLang(lang)) notFound();
  const t = words[lang];
  const {seconds, scenes, wave} = demo[lang];
  // The scene that the other steps film and take apart, as it is in the file of that video.
  const script = JSON.stringify(scenes[2].source, null, 2).replace(
    /\[\s+([\d,\s]+?)\s+\]/g,
    (_, numbers: string) => `[${numbers.replace(/\s+/g, " ")}]`,
  );
  const doc = (slug: string) => `/${lang}/docs/${slug}`;
  const more = (href: string, text: string) => (
    <Link className="link" href={href}>
      {text}
      <ArrowRight size={16} aria-hidden />
    </Link>
  );
  const command = (
    <div className="command">
      <code>{install}</code>
      <CopyButton text={install} label={t.hero.copy} done={t.hero.copied} />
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
        lang={lang}
        seconds={seconds}
        scenes={scenes.map(({name, from, to, clicks}) => ({name, from, to, clicks}))}
        wave={wave}
        words={t.hero}
      >
        <h1>
          {t.hero.title.split(" ").map((word, i) => (
            <span key={i} style={{animationDelay: `${i * 70}ms`}}>
              {word}{" "}
            </span>
          ))}
        </h1>
        <p>{t.hero.text}</p>
        {command}
        <p className="small">{t.hero.note}</p>
        {more(doc("getting-started"), t.hero.start)}
      </Player>
      <Steps lang={lang} words={t.steps} script={<Code code={script} language="json" />} />
      <Change lang={lang} words={t.change} />
      <section className="films page">
        <h2>{t.films.title}</h2>
        <dl>
          {t.films.rows.map(([name, how]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{how}</dd>
            </div>
          ))}
        </dl>
        {more(`${doc("making-videos")}#what-can-be-filmed`, t.films.more)}
      </section>
      <section className="agents page">
        <div>
          <h2>{t.agents.title}</h2>
          <p>{t.agents.text}</p>
          {more(`/${lang}/docs#compatibility`, t.agents.more)}
        </div>
        <div>
          <h3>{t.agents.tested}</h3>
          {agents(TESTED)}
          <h3>{t.agents.files}</h3>
          {agents(BY_FILES)}
        </div>
      </section>
      <section className="local">
        <div className="page">
          <h2>{t.local.title}</h2>
          <p>{t.local.text}</p>
          {more(doc("privacy"), t.local.more)}
          {command}
        </div>
      </section>
    </>
  );
}
