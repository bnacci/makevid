import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import {docPath, latest} from "@/lib/docs";
import {route} from "@/lib/routes.generated";
import {file, npm, origin, repository} from "@/lib/site";
import {LanguageSelect, ThemeButton} from "./controls";
import {TrioooLogo} from "./triooo-logo";

export function Header() {
  const t = useTranslations("nav");
  return (
    <header className="header">
      <div className="page">
        <Link href={route("home")} className="logo" aria-label="makevid">
          <img className="on-light" src={file("/logo-light.webp")} width={300} height={62} alt="" />
          <img className="on-dark" src={file("/logo-dark.webp")} width={300} height={62} alt="" />
        </Link>
        <nav>
          <Link href={docPath(latest)}>{t("docs")}</Link>
          <Link href={route("changelog")}>{t("changelog")}</Link>
          <a className="wide" href={repository}>
            GitHub
          </a>
        </nav>
        <LanguageSelect />
        <ThemeButton />
      </div>
    </header>
  );
}

export function Footer() {
  const t = useTranslations();
  return (
    <footer className="footer">
      <div className="page">
        <a className="maker" href={origin}>
          {t("footer.by")}
          <TrioooLogo />
        </a>
        <span>{t("footer.license")}</span>
        <nav>
          <Link href={docPath(latest)}>{t("nav.docs")}</Link>
          <Link href={route("changelog")}>{t("nav.changelog")}</Link>
          <a href={repository}>GitHub</a>
          <a href={npm}>npm</a>
        </nav>
      </div>
    </footer>
  );
}
