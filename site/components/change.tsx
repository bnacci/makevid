"use client";

import {useLocale, useTranslations} from "next-intl";
import {useState} from "react";
import {file} from "@/lib/site";
import {container, Section, SectionTitle} from "./section";
import {RadioGroup, RadioGroupItem} from "./ui/radio-group";

/** Each request of the example, and the size of its picture. */
const sizes = {
  original: [720, 1280],
  blue: [720, 1280],
  square: [720, 720],
  horizontal: [1280, 720],
};
type Request = keyof typeof sizes;
const REQUESTS = Object.keys(sizes) as Request[];

/** The same second of the video after each request. All four are real renders. */
export function Change() {
  const t = useTranslations("change");
  const lang = useLocale();
  const [now, setNow] = useState<Request>("original");
  const source = (id: string) => file(`/demo/${lang}/${id}.webp`);
  return (
    <Section tone="white" className="py-24 sm:py-36">
      <div className={`${container} grid items-center gap-x-18 gap-y-12 lg:grid-cols-[5fr_7fr]`}>
        <div>
          <SectionTitle title={t("title")} text={t("text")} />
          <RadioGroup
            className="mt-10 gap-1.5"
            aria-label={t("title")}
            value={now}
            onValueChange={value => setNow(value as Request)}
          >
            {REQUESTS.map(id => (
              <label
                key={id}
                className="flex cursor-pointer items-center gap-4 rounded-2xl px-4 py-3.5 text-lg text-muted-foreground transition-colors hover:text-foreground has-data-checked:bg-muted has-data-checked:text-foreground"
              >
                <RadioGroupItem value={id} />
                {t(`options.${id}`)}
              </label>
            ))}
          </RadioGroup>
        </div>
        <div className="change-frame arrive" data-shape={now}>
          <div>
            {REQUESTS.map(id => (
              <img
                key={id}
                src={source(id)}
                width={sizes[id][0]}
                height={sizes[id][1]}
                data-on={id === now || undefined}
                alt={id === now ? `${t("alt")}: ${t(`options.${id}`)}` : ""}
                loading="lazy"
              />
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
