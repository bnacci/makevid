import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";
import {docPath, latest} from "@/lib/docs";
import {route} from "@/lib/routes.generated";
import {npm, repository, triooo} from "@/lib/site";
import {Logo} from "./logo";
import {container} from "./section";
import {TrioooLogo} from "./triooo-logo";

export function Footer() {
  const t = useTranslations();
  const columns = [
    {
      title: t("footer.product"),
      links: [
        {href: docPath(latest, "getting-started"), name: t("nav.start")},
        {href: docPath(latest), name: t("nav.docs")},
        {href: route("changelog"), name: t("nav.changelog")},
      ],
    },
    {
      title: t("footer.project"),
      links: [
        {href: repository, name: "GitHub"},
        {href: npm, name: "npm"},
        {href: `${repository}/blob/main/LICENSE`, name: t("footer.license")},
      ],
    },
  ];
  return (
    <footer className="dark bg-night text-foreground">
      <div className={`${container} pt-20 pb-10`}>
        <div className="flex flex-wrap justify-between gap-x-24 gap-y-14">
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-muted-foreground">
              {t("footer.text")}
            </p>
          </div>
          <div className="flex flex-wrap gap-x-20 gap-y-10">
            {columns.map(({title, links}) => (
              <nav key={title} aria-label={title}>
                <p className="text-sm font-semibold">{title}</p>
                <ul className="mt-4 grid gap-3 text-sm text-muted-foreground">
                  {links.map(({href, name}) => (
                    <li key={href}>
                      {href.startsWith("/") ? (
                        <Link href={href} className="transition-colors hover:text-foreground">
                          {name}
                        </Link>
                      ) : (
                        <a href={href} className="transition-colors hover:text-foreground">
                          {name}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <a
          href={triooo}
          className="mt-20 flex items-center gap-3 border-t pt-8 text-[13px] text-muted-foreground transition-colors hover:text-foreground [&_svg]:w-20 [&_svg]:text-foreground"
        >
          {t("footer.by")}
          <TrioooLogo />
        </a>
      </div>
    </footer>
  );
}
