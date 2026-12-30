"use client";

import {cn} from "cn";
import {ArrowRight, Menu, X} from "lucide-react";
import {useTranslations} from "next-intl";
import {useEffect, useState} from "react";
import {Link, usePathname} from "@/i18n/navigation";
import {route} from "@/lib/routes.generated";
import {repository} from "@/lib/site";
import {LanguageMenu, ThemeButton} from "./controls";
import {Logo} from "./logo";
import {ArrowLink} from "./section";
import {Button} from "./ui/button";
import {Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger} from "./ui/sheet";

/**
 * As wide as the page and with no background at the top; on scrolling, a bar that floats. Over
 * the dark start of the landing page it is dark too.
 */
export function Header({docs, start}: {docs: string; start: string}) {
  const t = useTranslations("nav");
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const look = () => setScrolled(scrollY > 40);
    look();
    addEventListener("scroll", look, {passive: true});
    return () => removeEventListener("scroll", look);
  }, []);
  const links = [
    {href: docs, name: t("docs")},
    {href: route("changelog"), name: t("changelog")},
  ];
  const current = (href: string) => (path.startsWith(href) ? "page" : undefined);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-4">
      <div
        className={cn(
          "pointer-events-auto mx-auto flex h-14 items-center gap-2 rounded-full pr-2 pl-4 text-foreground transition-[max-width,background-color,box-shadow] duration-500 ease-(--out) sm:pl-5",
          // As wide as what is under it: the documentation has three columns.
          !scrolled && (path.startsWith("/docs") ? "max-w-300 xl:max-w-340" : "max-w-300"),
          !scrolled && path === "/" && "dark",
          scrolled &&
            "max-w-215 bg-card/85 shadow-[0_10px_40px_-12px_rgb(10_13_24/0.3)] ring-1 ring-foreground/8 backdrop-blur-xl backdrop-saturate-150",
        )}
      >
        <Link href={route("home")} aria-label="makevid" className="shrink-0">
          <Logo />
        </Link>
        <nav className="mx-auto hidden items-center gap-0.5 text-sm font-medium md:flex">
          {links.map(({href, name}) => (
            <Link
              key={href}
              href={href}
              aria-current={current(href)}
              className="flex h-9 items-center rounded-full px-3.5 text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground aria-[current=page]:text-foreground"
            >
              {name}
            </Link>
          ))}
          <a
            href={repository}
            className="flex h-9 items-center rounded-full px-3.5 text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
          >
            GitHub
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <LanguageMenu />
          <ThemeButton />
          <ArrowLink href={start} variant="default" className="ml-1 hidden sm:inline-flex">
            {t("start")}
          </ArrowLink>
          <Sheet>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("menu")} />
              }
            >
              <Menu className="size-5" aria-hidden />
            </SheetTrigger>
            <SheetContent
              side="top"
              showCloseButton={false}
              className="gap-0 rounded-b-3xl px-5 pt-3 pb-6"
            >
              <div className="flex h-14 items-center justify-between pl-2">
                <SheetTitle>
                  <Logo />
                  <span className="sr-only">{t("menu")}</span>
                </SheetTitle>
                <SheetClose render={<Button variant="ghost" size="icon" aria-label={t("close")} />}>
                  <X className="size-5" aria-hidden />
                </SheetClose>
              </div>
              <nav className="mt-3 grid">
                {[...links, {href: start, name: t("start")}].map(({href, name}) => (
                  <SheetClose
                    key={href}
                    nativeButton={false}
                    role={undefined}
                    render={<Link href={href} />}
                    className="flex items-center justify-between rounded-2xl px-3 py-3 text-2xl font-medium tracking-tight hover:bg-muted"
                  >
                    {name}
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                  </SheetClose>
                ))}
                <a
                  href={repository}
                  className="flex items-center justify-between rounded-2xl px-3 py-3 text-2xl font-medium tracking-tight hover:bg-muted"
                >
                  GitHub
                  <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                </a>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
