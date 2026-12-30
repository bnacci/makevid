"use client";

import {useState} from "react";
import {file} from "@/lib/site";
import type {Words} from "@/lib/words";

/** The same second of the video after each request. All four are real renders. */
export function Change({lang, words}: {lang: string; words: Words["change"]}) {
  const [now, setNow] = useState(words.options[0].id);
  const sizes: Record<string, [number, number]> = {
    original: [720, 1280],
    blue: [720, 1280],
    square: [720, 720],
    horizontal: [1280, 720],
  };
  const source = (id: string) => file(`/demo/${lang}/${id}.webp`);
  return (
    <section className="change page">
      <div>
        <h2>{words.title}</h2>
        <p>{words.text}</p>
        <fieldset>
          <legend className="unseen">{words.title}</legend>
          {words.options.map(({id, ask}) => (
            <label key={id}>
              <input type="radio" name="change" checked={now === id} onChange={() => setNow(id)} />
              {ask}
            </label>
          ))}
        </fieldset>
      </div>
      <div className="change-frame" data-shape={now}>
        <div>
          {words.options.map(({id, ask}) => (
            <img
              key={id}
              src={source(id)}
              width={sizes[id][0]}
              height={sizes[id][1]}
              data-on={id === now || undefined}
              alt={id === now ? `${words.alt}: ${ask}` : ""}
              loading="lazy"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
