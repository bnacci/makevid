"use client";

import {cn} from "cn";
import {ListTree, Search} from "lucide-react";
import {useLocale, useTranslations} from "next-intl";
import {type ReactNode, useEffect, useRef, useState} from "react";
import {Link, useRouter} from "@/i18n/navigation";
import {route} from "@/lib/routes.generated";
import {Badge} from "./ui/badge";
import {Button} from "./ui/button";
import {Command, CommandInput, CommandItem, CommandList} from "./ui/command";
import {Dialog, DialogContent, DialogTitle} from "./ui/dialog";
import {Kbd} from "./ui/kbd";
import {ScrollArea} from "./ui/scroll-area";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "./ui/select";
import {Sheet, SheetContent, SheetTitle, SheetTrigger} from "./ui/sheet";

export interface Group {
  title: string;
  pages: {title: string; href: string}[];
}

/** Goes to the same page of another version or, if that one did not have it, to its start. */
export function VersionSelect({
  value,
  options,
}: {
  value: string;
  options: {version: string; current: boolean; href: string}[];
}) {
  const t = useTranslations("docs");
  const router = useRouter();
  const name = (version: string) => (
    <>
      {version}
      {options.find(option => option.version === version)?.current && (
        <Badge className="bg-brand-soft text-brand">{t("current")}</Badge>
      )}
    </>
  );
  return (
    <Select
      value={value}
      onValueChange={version => {
        const to = options.find(option => option.version === version);
        if (to) router.push(to.href);
      }}
    >
      <SelectTrigger
        aria-label={t("version")}
        className="w-full cursor-pointer rounded-full bg-card pr-3 pl-4 data-[size=default]:h-11 dark:bg-card"
      >
        <span className="text-muted-foreground">{t("version")}</span>
        <SelectValue className="gap-2">{name}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} sideOffset={8} className="rounded-2xl p-1.5">
        {options.map(({version}) => (
          <SelectItem
            key={version}
            value={version}
            className="cursor-pointer rounded-xl py-2.5 pl-3"
          >
            {name(version)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The pages of a version, in their groups, with the one being read marked. */
function Pages({groups, now, onChoose}: {groups: Group[]; now: string; onChoose?: () => void}) {
  return groups.map(({title, pages}) => (
    <div key={title} className="not-first:mt-7">
      {title && <p className="mb-1.5 px-3 text-[13px] text-muted-foreground">{title}</p>}
      <ul className="grid gap-0.5">
        {pages.map(({title, href}) => (
          <li key={href}>
            <Link
              href={href}
              onClick={onChoose}
              aria-current={href === now ? "page" : undefined}
              className="block rounded-xl px-3 py-2 text-[15px] leading-snug text-foreground/75 transition-colors hover:bg-foreground/5 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:font-medium aria-[current=page]:text-foreground aria-[current=page]:ring-1 aria-[current=page]:ring-foreground/8"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  ));
}

/** Search, version and pages: at the side or, on a phone, behind a button. */
export function DocsNav({
  groups,
  now,
  children,
}: {
  groups: Group[];
  now: string;
  children: ReactNode;
}) {
  const t = useTranslations("docs");
  const [open, setOpen] = useState(false);
  return (
    <aside className="lg:sticky lg:top-(--header) lg:flex lg:h-[calc(100dvh-var(--header))] lg:flex-col lg:pt-4">
      <div className="grid gap-2 sm:max-lg:grid-cols-2 lg:pr-3">{children}</div>
      <ScrollArea className="mt-6 min-h-0 flex-1 max-lg:hidden">
        <nav aria-label={t("pages")} className="pr-3 pb-10">
          <Pages groups={groups} now={now} />
        </nav>
      </ScrollArea>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={<Button variant="outline" className="mt-2 h-11 w-full bg-card lg:hidden" />}
        >
          <ListTree aria-hidden />
          <span className="flex-1 truncate text-left">
            {groups.flatMap(({pages}) => pages).find(({href}) => href === now)?.title}
          </span>
          <span className="text-muted-foreground">{t("pages")}</span>
        </SheetTrigger>
        <SheetContent side="left" showCloseButton={false} className="gap-0 bg-background">
          <SheetTitle className="px-7 pt-6 pb-3 text-lg">{t("pages")}</SheetTitle>
          <ScrollArea className="min-h-0 flex-1">
            <nav aria-label={t("pages")} className="px-4 pb-8">
              <Pages groups={groups} now={now} onChoose={() => setOpen(false)} />
            </nav>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </aside>
  );
}

/** The headings of the page, with the one being read marked. */
export function Contents({headings}: {headings: {id: string; title: string; level: number}[]}) {
  const t = useTranslations("docs");
  const [now, setNow] = useState("");
  useEffect(() => {
    const marks = headings.flatMap(({id}) => document.getElementById(id) ?? []);
    const look = () =>
      setNow(marks.findLast(mark => mark.getBoundingClientRect().top < 140)?.id ?? "");
    look();
    addEventListener("scroll", look, {passive: true});
    return () => removeEventListener("scroll", look);
  }, [headings]);
  return (
    <ScrollArea className="sticky top-(--header) h-[calc(100dvh-var(--header))] max-xl:hidden">
      <nav aria-label={t("contents")} className="pt-7 pb-10 text-sm">
        <p className="mb-2 px-3 text-[13px] text-muted-foreground">{t("contents")}</p>
        {headings.map(({id, title, level}) => (
          <a
            key={id}
            href={`#${id}`}
            aria-current={now === id || undefined}
            className={cn(
              "block border-l py-1.5 pr-3 pl-3 leading-snug text-muted-foreground transition-colors hover:text-foreground aria-[current=true]:border-brand aria-[current=true]:text-brand",
              level > 2 && "pl-6",
            )}
          >
            {title}
          </a>
        ))}
      </nav>
    </ScrollArea>
  );
}

interface Entry {
  page: string;
  title: string;
  path: string;
  text: string;
}

const simple = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");

/** Titles first, then the pages where every word appears. */
function find(entries: Entry[], query: string) {
  const wanted = simple(query).split(/\s+/).filter(Boolean);
  if (!wanted.length) return entries.filter(entry => !entry.path.includes("#"));
  const score = (entry: Entry) => {
    const title = simple(`${entry.title} ${entry.page}`);
    const all = `${title} ${simple(entry.text)}`;
    if (!wanted.every(word => all.includes(word))) return 0;
    return 1 + wanted.filter(word => simple(entry.title).includes(word)).length * 2;
  };
  return entries
    .map(entry => ({entry, points: score(entry)}))
    .filter(({points}) => points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, 30)
    .map(({entry}) => entry);
}

/** The part of the text around the first word found. */
function excerpt(text: string, query: string) {
  const [word = ""] = simple(query).split(/\s+/);
  const at = Math.max(0, simple(text).indexOf(word) - 30);
  const space = text.indexOf(" ", at) + 1;
  // Japanese has few spaces, and the next one can be after the word.
  const from = at && (space && space < at + 20 ? space : at);
  return (from ? "… " : "") + text.slice(from, from + 120);
}

export function DocsSearch({version}: {version: string}) {
  const t = useTranslations("search");
  const locale = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const found = entries ? find(entries, query) : [];

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setOpen(true);
    };
    addEventListener("keydown", shortcut);
    return () => removeEventListener("keydown", shortcut);
  }, []);
  // The texts of the documentation only come when somebody searches.
  useEffect(() => {
    if (!open || entries) return;
    setFailed(false);
    fetch(route.url("search.$file", {params: {file: `${version}.json`}, locale}))
      .then(answer => (answer.ok ? answer.json() : Promise.reject(answer.status)))
      .then(setEntries, () => setFailed(true));
  }, [open, entries, version, locale]);

  return (
    <>
      <Button
        variant="outline"
        className="h-11 w-full justify-start bg-card px-4 font-normal text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Search aria-hidden />
        {t("open")}
        <Kbd className="ml-auto max-lg:hidden">Ctrl K</Kbd>
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={shown => !shown && setQuery("")}
      >
        <DialogContent
          showCloseButton={false}
          className="top-[12dvh] translate-y-0 overflow-hidden rounded-3xl p-0 sm:max-w-xl"
        >
          <DialogTitle className="sr-only">{t("placeholder")}</DialogTitle>
          <Command shouldFilter={false} label={t("placeholder")} className="p-0">
            <CommandInput
              autoFocus
              placeholder={t("placeholder")}
              value={query}
              onValueChange={text => {
                setQuery(text);
                list.current?.scrollTo(0, 0);
              }}
            />
            <CommandList ref={list} label={t("open")} className="max-h-[min(28rem,60dvh)] p-2">
              {found.map(entry => (
                <CommandItem
                  key={entry.path}
                  value={entry.path}
                  className="block cursor-pointer px-3 py-2.5"
                  onSelect={() => {
                    setOpen(false);
                    router.push(entry.path);
                  }}
                >
                  <span className="text-[15px] font-medium">{entry.title}</span>
                  {entry.title !== entry.page && (
                    <span className="ml-2.5 text-muted-foreground">{entry.page}</span>
                  )}
                  <span className="mt-0.5 block truncate text-muted-foreground">
                    {excerpt(entry.text, query)}
                  </span>
                </CommandItem>
              ))}
            </CommandList>
            {(failed || (entries && !found.length)) && (
              <p role="status" className="px-5 pt-3 pb-6 text-muted-foreground">
                {failed ? t("failed") : t("none")}
              </p>
            )}
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
