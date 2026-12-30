// How long a render takes and how big it comes out, before it starts.
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {home} from "./spec.js";

/** Where the speed of this computer is kept. */
const speedPath = () => join(home(), ".speed.json");

/** By format: milliseconds per frame and bytes per second of video. */
const speeds = () => {
  try {
    return JSON.parse(readFileSync(speedPath(), "utf8"));
  } catch {
    return {};
  }
};

/**
 * Keeps how fast this computer rendered, for the next estimate.
 * @param {any} timeline
 * @param {number} milliseconds
 * @param {number} bytes
 */
export function learn(timeline, milliseconds, bytes) {
  try {
    mkdirSync(home(), {recursive: true});
    writeFileSync(
      speedPath(),
      JSON.stringify({
        ...speeds(),
        [timeline.format]: {
          frame: milliseconds / (timeline.seconds * timeline.fps),
          second: bytes / timeline.seconds,
        },
      }),
    );
  } catch {
    /* an estimate is not worth a failed render */
  }
}

/**
 * How long a render will take and how big it will be. Before the first one here, a range measured
 * on common computers.
 * @param {any} timeline
 * @returns {any}
 */
export function estimate({format, seconds, fps}) {
  const frames = Math.round(seconds * fps);
  const known = speeds()[format];
  const [fast, slow] = known ? [known.frame * 0.85, known.frame * 1.25] : [40, 200];
  const [small, large] = known ? [known.second * 0.7, known.second * 1.4] : [0.1e6, 0.6e6];
  const one = x => Math.max(0.1, Math.round(x * 10) / 10);
  return {
    seconds,
    frames,
    renderSeconds: [fast, slow].map(ms => Math.max(5, Math.round((frames * ms) / 1000))),
    megabytes: [small, large].map(b => one((b * seconds) / 1e6)),
    basis: known
      ? "the last render on this computer"
      : "common computers; closer after the first render here",
  };
}

/** Seconds, or minutes when there are many. */
const time = s => (s < 90 ? `${s} s` : `${Math.round(s / 60)} min`);

/**
 * The estimate as a sentence.
 * @param {any} timeline
 */
export const forecast = timeline => {
  const e = estimate(timeline);
  return `Rendering: ${e.frames} frames, about ${time(e.renderSeconds[0])} to ${time(e.renderSeconds[1])}, ${e.megabytes[0]} to ${e.megabytes[1]} MB (from ${e.basis}).`;
};
