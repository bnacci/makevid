"use client";

import {cn} from "cn";
import {Check, ChevronDown, Copy, Moon, Sun} from "lucide-react";
import {type Locale, useLocale, useTranslations} from "next-intl";
import {useTheme} from "next-themes";
import {type ComponentProps, useEffect, useState} from "react";
import {usePathname, useRouter} from "@/i18n/navigation";
import {Flag} from "./flag";
import {Button} from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {Tooltip, TooltipContent, TooltipTrigger} from "./ui/tooltip";

/** Each language by its own name, so that whoever reads it finds it. */
const LANGUAGES: Record<Locale, {name: string; short: string}> = {
  en: {name: "English", short: "EN"},
  "pt-BR": {name: "Português", short: "PT"},
  es: {name: "Español", short: "ES"},
  ja: {name: "日本語", short: "JA"},
};

/** A button with only an icon, which says what it does to whoever stops on it. */
export function IconButton({label, ...props}: {label: string} & ComponentProps<typeof Button>) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon" aria-label={label} {...props} />}
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The same page in another language. next-intl keeps the choice, for addresses without one. */
export function LanguageMenu({className}: {className?: string}) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const path = usePathname();
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="sm" className={cn("px-2.5", className)} />}
        aria-label={`${t("language")}: ${LANGUAGES[locale].name}`}
      >
        <Flag locale={locale} />
        {LANGUAGES[locale].short}
        <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-48 rounded-2xl p-1.5">
        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(to: Locale) => router.replace(path + location.hash, {locale: to})}
        >
          {Object.entries(LANGUAGES).map(([code, {name}]) => (
            <DropdownMenuRadioItem
              key={code}
              value={code}
              lang={code}
              closeOnClick
              className="cursor-pointer gap-3 rounded-xl px-3 py-2.5"
            >
              <Flag locale={code as Locale} />
              {name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ThemeButton() {
  const label = useTranslations("nav")("theme");
  const {resolvedTheme, setTheme} = useTheme();
  // The icon is of the theme and not of the place: the header can be over a dark section.
  return (
    <IconButton label={label} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <Sun className="hidden in-[html.dark]:block" aria-hidden />
      <Moon className="in-[html.dark]:hidden" aria-hidden />
    </IconButton>
  );
}

export function CopyButton({
  text,
  label,
  done,
  className,
}: {
  text: string;
  label: string;
  done: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <>
      <IconButton
        label={label}
        className={cn("text-muted-foreground", className)}
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => setCopied(true),
            () => {},
          )
        }
      >
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      </IconButton>
      <span className="sr-only" role="status">
        {copied ? done : ""}
      </span>
    </>
  );
}
