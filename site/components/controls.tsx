"use client";

import {Check, Copy, Moon, Sun} from "lucide-react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useTheme} from "next-themes";
import {useEffect, useState} from "react";
import {basePath, type Lang} from "@/lib/site";

/** The same page in the other language. The choice is kept for the addresses without one. */
export function LanguageLink({lang, label}: {lang: Lang; label: string}) {
  const other: Lang = lang === "en" ? "pt-BR" : "en";
  const path = usePathname().replace(/^\/[^/]+/, "");
  return (
    <Link
      className="tool"
      href={`/${other}${path}`}
      hrefLang={other}
      aria-label={label}
      title={label}
      onClick={() => {
        document.cookie = `makevid-language=${other}; path=${basePath}; max-age=31536000; samesite=lax`;
      }}
    >
      {other === "en" ? "EN" : "PT"}
    </Link>
  );
}

export function ThemeButton({label}: {label: string}) {
  const {resolvedTheme, setTheme} = useTheme();
  return (
    <button
      type="button"
      className="tool"
      aria-label={label}
      title={label}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="on-dark" size={18} aria-hidden />
      <Moon className="on-light" size={18} aria-hidden />
    </button>
  );
}

export function CopyButton({text, label, done}: {text: string; label: string; done: string}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      className="copy"
      aria-label={label}
      title={label}
      onClick={() =>
        navigator.clipboard.writeText(text).then(
          () => setCopied(true),
          () => {},
        )
      }
    >
      {copied ? <Check size={17} aria-hidden /> : <Copy size={17} aria-hidden />}
      <span className="unseen" role="status">
        {copied ? done : ""}
      </span>
    </button>
  );
}
