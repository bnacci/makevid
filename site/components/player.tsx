"use client";

import {Pause, Play, Volume2, VolumeX} from "lucide-react";
import {useLocale, useTranslations} from "next-intl";
import {type CSSProperties, useEffect, useRef, useState} from "react";
import {file} from "@/lib/site";
import {IconButton} from "./controls";
import {container} from "./section";
import {Slider} from "./ui/slider";

interface Scene {
  name: string;
  from: number;
  to: number;
  clicks: number[];
}

/** A video made with makevid and, under it, its own scenes and sound, to drag through. */
export function Player({
  seconds,
  scenes,
  wave,
  children,
}: {
  seconds: number;
  scenes: Scene[];
  wave: number[];
  children: React.ReactNode;
}) {
  const t = useTranslations("hero");
  const lang = useLocale();
  const video = useRef<HTMLVideoElement>(null);
  const line = useRef<HTMLDivElement>(null);
  /** Where the slider is: the line that moves over the scenes is drawn in every frame, apart. */
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [scene, setScene] = useState(0);
  /** Only a person's own pause is respected when the video comes back to the screen. */
  const stopped = useRef(false);

  useEffect(() => {
    const player = video.current!;
    let frame = 0;
    const draw = () => {
      const now = player.currentTime;
      line.current?.style.setProperty("--at", String(now / seconds));
      setScene(
        Math.max(
          0,
          scenes.findLastIndex(({from}) => from <= now),
        ),
      );
    };
    const follow = () => {
      draw();
      frame = player.paused ? 0 : requestAnimationFrame(follow);
    };
    const changed = () => {
      setPlaying(!player.paused);
      cancelAnimationFrame(frame);
      follow();
    };
    for (const name of ["play", "pause", "seeked"]) player.addEventListener(name, changed);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) stopped.current = true;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player.pause();
      else if (!stopped.current) player.play().catch(() => {});
    });
    seen.observe(player);
    const tell = () => setNow(player.currentTime);
    player.addEventListener("timeupdate", tell);
    changed();
    return () => {
      seen.disconnect();
      player.removeEventListener("timeupdate", tell);
      cancelAnimationFrame(frame);
      for (const name of ["play", "pause", "seeked"]) player.removeEventListener(name, changed);
    };
  }, [scenes, seconds]);

  function toggle() {
    const player = video.current!;
    stopped.current = !player.paused;
    if (player.paused) void player.play();
    else player.pause();
  }
  const bars = (
    <svg viewBox={`0 0 ${wave.length} 100`} preserveAspectRatio="none" aria-hidden>
      {wave.map((loud, i) => (
        <rect key={i} x={i + 0.2} width={0.6} y={50 - loud * 50} height={loud * 100} />
      ))}
    </svg>
  );
  return (
    <div className={`hero ${container}`}>
      <div>{children}</div>
      <div className="hero-video">
        <video
          ref={video}
          src={file(`/demo/${lang}/video.mp4`)}
          poster={file(`/demo/${lang}/poster.webp`)}
          width={720}
          height={1280}
          muted={muted}
          loop
          playsInline
          preload="auto"
          onClick={toggle}
        />
      </div>
      <div className="timeline">
        <div className="-ml-2 mb-2 flex items-center gap-1">
          <IconButton label={playing ? t("pause") : t("play")} onClick={toggle}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </IconButton>
          <IconButton label={muted ? t("sound") : t("mute")} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
          </IconButton>
          <p className="ml-2 text-sm font-medium">{scenes[scene].name}</p>
        </div>
        <div className="track" ref={line}>
          <div className="scenes">
            {scenes.map(({from, to, clicks}, i) => (
              <div
                key={from}
                style={{flexGrow: to - from, "--i": i} as CSSProperties}
                data-now={i === scene || undefined}
              >
                <img src={file(`/demo/${lang}/scene-${i}.webp`)} width={270} height={480} alt="" />
                {clicks.map(at => (
                  <i key={at} style={{left: `${((at - from) / (to - from)) * 100}%`}} />
                ))}
              </div>
            ))}
          </div>
          <div className="wave">
            {bars}
            {bars}
          </div>
          <div className="playhead" />
          <Slider
            className="absolute inset-0 opacity-0 *:h-full *:cursor-ew-resize *:touch-pan-y"
            thumbAlignment="center"
            min={0}
            max={seconds}
            step={0.05}
            value={[now]}
            label={t("seek")}
            valueText={scenes[scene].name}
            onValueChange={value => {
              const [to] = [value].flat();
              video.current!.currentTime = to;
              setNow(to);
            }}
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{t("caption")}</p>
      </div>
    </div>
  );
}
