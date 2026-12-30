import Link from "next/link";
import {file, type Lang, npm, origin, repository} from "@/lib/site";
import type {Words} from "@/lib/words";
import {TrioooLogo} from "./triooo-logo";
import {LanguageLink, ThemeButton} from "./controls";

export function Header({lang, words}: {lang: Lang; words: Words}) {
  return (
    <header className="header">
      <div className="page">
        <Link href={`/${lang}`} className="logo" aria-label="makevid">
          <img className="on-light" src={file("/logo-light.webp")} width={300} height={62} alt="" />
          <img className="on-dark" src={file("/logo-dark.webp")} width={300} height={62} alt="" />
        </Link>
        <nav>
          <Link href={`/${lang}/docs`}>{words.nav.docs}</Link>
          <Link href={`/${lang}/changelog`}>{words.nav.changelog}</Link>
          <a className="wide" href={repository}>
            GitHub
          </a>
        </nav>
        <LanguageLink lang={lang} label={words.nav.language} />
        <ThemeButton label={words.nav.theme} />
      </div>
    </header>
  );
}

export function Footer({lang, words}: {lang: Lang; words: Words}) {
  return (
    <footer className="footer">
      <div className="page">
        <a className="maker" href={origin}>
          {words.footer.by}
          <TrioooLogo />
        </a>
        <span>{words.footer.license}</span>
        <nav>
          <Link href={`/${lang}/docs`}>{words.nav.docs}</Link>
          <Link href={`/${lang}/changelog`}>{words.nav.changelog}</Link>
          <a href={repository}>GitHub</a>
          <a href={npm}>npm</a>
        </nav>
      </div>
    </footer>
  );
}
