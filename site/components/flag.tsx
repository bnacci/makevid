import {IconBrazil, IconJapan, IconSpain, IconUnitedStates} from "nucleo-flags";
import type {Locale} from "next-intl";

const flags: Record<Locale, typeof IconBrazil> = {
  en: IconUnitedStates,
  "pt-BR": IconBrazil,
  es: IconSpain,
  ja: IconJapan,
};

/** The flag beside the name of a language, in a circle. */
export function Flag({locale}: {locale: Locale}) {
  const Icon = flags[locale];
  return (
    <span
      aria-hidden
      className="relative size-5 shrink-0 overflow-hidden rounded-full after:absolute after:inset-0 after:rounded-full after:ring-1 after:ring-black/15 after:ring-inset"
    >
      {/* The icon has the flag in the middle of 32×32: this keeps the flag alone. */}
      <Icon viewBox="2 6 28 20" preserveAspectRatio="xMidYMid slice" className="block size-full" />
    </span>
  );
}
