"use client";

import {useLocale, useTranslations} from "next-intl";
import {type CSSProperties, type ReactNode, useEffect, useRef, useState} from "react";
import {file} from "@/lib/site";
import {words} from "@/lib/text";
import {container, Section, SectionTitle} from "./section";

/** Where the pointer of the recording waits and where it clicks, in parts of the screen. */
const POINTER = {from: [0.834, 0.6], to: [0.584, 0.347]};
const LAYERS = ["bg", "screen", "title", "pointer"] as const;
const STEPS = ["ask", "film", "script", "draw"] as const;

/**
 * How a video is made, in four scenes that the scroll moves. Each text is as tall as the
 * window; `--q`, from 0 to 1, is how far the reader is in it, and the rest is in globals.css.
 */
export function Steps({script}: {script: ReactNode}) {
  const t = useTranslations("steps");
  const lang = useLocale();
  const texts = useRef<HTMLOListElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const items = [...texts.current!.children];
      // On a phone the drawing covers the upper half, so each text counts as soon as it appears.
      const middle = innerHeight * (innerWidth > 860 ? 0.6 : 0.95);
      const now = Math.max(
        0,
        items.findLastIndex(item => item.getBoundingClientRect().top < middle),
      );
      items.forEach((item, i) => {
        const {top, height} = item.getBoundingClientRect();
        const q = Math.min(1, Math.max(0, (middle - top) / height));
        (stage.current!.children[i] as HTMLElement).style.setProperty("--q", q.toFixed(4));
      });
      setStep(now);
    };
    const later = () => {
      frame ||= requestAnimationFrame(measure);
    };
    measure();
    addEventListener("scroll", later, {passive: true});
    addEventListener("resize", later);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", later);
      removeEventListener("resize", later);
    };
  }, []);

  const ask = words(t("request"));
  const position = {
    "--x0": POINTER.from[0],
    "--y0": POINTER.from[1],
    "--x1": POINTER.to[0],
    "--y1": POINTER.to[1],
  } as CSSProperties;
  const on = (i: number) => ({"data-on": i === step || undefined});
  return (
    <Section className="pt-24 sm:pt-36">
      <SectionTitle title={t("title")} className={container} />
      <div className={`steps ${container}`}>
        <div className="steps-stage" ref={stage} aria-hidden>
          <div className="ask" {...on(0)}>
            <p style={{"--n": ask.length} as CSSProperties}>
              {ask.map((word, i) => (
                <span key={i} style={{"--i": i} as CSSProperties}>
                  {word}
                </span>
              ))}
            </p>
            <p>{t("answer")}</p>
          </div>
          <div className="film" {...on(1)}>
            <div style={position}>
              <img
                src={file("/demo/recording-0.webp")}
                width={1000}
                height={900}
                alt=""
                loading="lazy"
              />
              <img
                src={file("/demo/recording-1.webp")}
                width={1000}
                height={900}
                alt=""
                loading="lazy"
              />
              <i />
              <svg viewBox="0 0 24 24">
                <path d="M4 2.5v17l4.6-4.3 3 6.6 3.2-1.4-3-6.5 6.4-.5z" />
              </svg>
            </div>
          </div>
          <div className="script" {...on(2)}>
            {script}
          </div>
          <div className="draw" {...on(3)}>
            <div>
              {LAYERS.map((layer, i) => (
                <div key={layer} style={{"--i": i} as CSSProperties}>
                  <img
                    src={file(`/demo/${lang}/${layer}.webp`)}
                    width={720}
                    height={1280}
                    alt=""
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
            <ul>
              {LAYERS.map((layer, i) => (
                <li key={layer} style={{"--i": i} as CSSProperties}>
                  {t(`layers.${layer}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <ol className="steps-texts" ref={texts}>
          {STEPS.map((name, i) => (
            <li key={name} {...on(i)}>
              <h3>{t(`${name}.title`)}</h3>
              <p>{t(`${name}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
