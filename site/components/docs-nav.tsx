"use client";

import {Search, X} from "lucide-react";
import {useLocale, useTranslations} from "next-intl";
import {useEffect, useId, useRef, useState} from "react";
import {useRouter} from "@/i18n/navigation";
import {route} from "@/lib/routes.generated";

/** Goes to the same page of another version or, if that one did not have it, to its start. */
export function VersionSelect({
  label,
  value,
  options,
}: {
  label: string;
  value: string;
  options: {version: string; label: string; href: string}[];
}) {
  const router = useRouter();
  return (
    <label className="version">
      <span>{label}</span>
      <select
        value={value}
        onChange={event => {
          const to = options.find(option => option.version === event.target.value);
          if (to) router.push(to.href);
        }}
      >
        {options.map(option => (
          <option key={option.version} value={option.version}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The headings of the page, with the one being read marked. */
export function Contents({
  label,
  headings,
}: {
  label: string;
  headings: {id: string; title: string; level: number}[];
}) {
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
    <nav className="contents" aria-label={label}>
      <p>{label}</p>
      {headings.map(({id, title, level}) => (
        <a key={id} href={`#${id}`} data-level={level} aria-current={now === id || undefined}>
          {title}
        </a>
      ))}
    </nav>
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
  const list = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const found = entries ? find(entries, query) : [];

  function open() {
    dialog.current?.showModal();
    if (entries) return;
    setFailed(false);
    fetch(route.url("search.$file", {params: {file: `${version}.json`}, locale}))
      .then(answer => (answer.ok ? answer.json() : Promise.reject(answer.status)))
      .then(setEntries, () => setFailed(true));
  }
  const latestOpen = useRef(open);
  latestOpen.current = open;
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      latestOpen.current();
    };
    addEventListener("keydown", shortcut);
    return () => removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    document.getElementById(`${list}-${at}`)?.scrollIntoView({block: "nearest"});
  }, [at, list]);

  function go(entry: Entry | undefined) {
    if (!entry) return;
    dialog.current?.close();
    router.push(entry.path);
  }
  return (
    <>
      <button type="button" className="search-button" onClick={open}>
        <Search size={16} aria-hidden />
        {t("open")}
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="search"
        aria-label={t("placeholder")}
        onClose={() => {
          setQuery("");
          setAt(0);
        }}
        onClick={event => event.target === dialog.current && dialog.current.close()}
      >
        <div className="search-field">
          <Search size={18} aria-hidden />
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls={list}
            aria-activedescendant={found.length ? `${list}-${at}` : undefined}
            aria-label={t("placeholder")}
            placeholder={t("placeholder")}
            value={query}
            onChange={event => {
              setQuery(event.target.value);
              setAt(0);
            }}
            onKeyDown={event => {
              const step = {ArrowDown: 1, ArrowUp: -1}[event.key];
              if (step && found.length) {
                event.preventDefault();
                setAt((at + step + found.length) % found.length);
              } else if (event.key === "Enter") go(found[at]);
            }}
          />
          <button
            type="button"
            className="tool"
            aria-label={t("close")}
            onClick={() => dialog.current?.close()}
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <ul id={list} role="listbox" aria-label={t("open")}>
          {found.map((entry, i) => (
            <li
              key={entry.path}
              id={`${list}-${i}`}
              role="option"
              aria-selected={i === at}
              onMouseMove={() => i !== at && setAt(i)}
              onClick={() => go(entry)}
            >
              <strong>{entry.title}</strong>
              {entry.title !== entry.page && <span>{entry.page}</span>}
              <small>{excerpt(entry.text, query)}</small>
            </li>
          ))}
        </ul>
        {(failed || (entries && !found.length)) && (
          <p role="status">{failed ? t("failed") : t("none")}</p>
        )}
      </dialog>
    </>
  );
}
