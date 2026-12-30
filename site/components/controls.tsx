"use client";

import {Check, Copy, Languages, Moon, Sun} from "lucide-react";
import {type Locale, useLocale, useTranslations} from "next-intl";
import {useTheme} from "next-themes";
import {useEffect, useState} from "react";
import {usePathname, useRouter} from "@/i18n/navigation";

/** Each language by its own name, so that whoever reads it finds it. */
const LANGUAGES: Record<Locale, string> = {
  en: "English",
  "pt-BR": "Português",
  es: "Español",
  ja: "日本語",
};

/** The same page in another language. next-intl keeps the choice, for addresses without one. */
export function LanguageSelect() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  return (
    <label className="tool language" title={t("language")}>
      <Languages size={18} aria-hidden />
      <select
        aria-label={t("language")}
        value={locale}
        onChange={event =>
          router.replace(path + location.hash, {locale: event.target.value as Locale})
        }
      >
        {Object.entries(LANGUAGES).map(([code, name]) => (
          <option key={code} value={code} lang={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ThemeButton() {
  const label = useTranslations("nav")("theme");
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
