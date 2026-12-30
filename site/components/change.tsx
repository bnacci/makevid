"use client";

import {useLocale, useTranslations} from "next-intl";
import {useState} from "react";
import {file} from "@/lib/site";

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
    <section className="change page">
      <div>
        <h2>{t("title")}</h2>
        <p>{t("text")}</p>
        <fieldset>
          <legend className="unseen">{t("title")}</legend>
          {REQUESTS.map(id => (
            <label key={id}>
              <input type="radio" name="change" checked={now === id} onChange={() => setNow(id)} />
              {t(`options.${id}`)}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="change-frame" data-shape={now}>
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
    </section>
  );
}
