/** Letters of languages written without spaces: Thai, Japanese and Chinese. */
const JOINED = /[\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF]/;

/** Punctuation where a person takes a breath. */
const STOP = /[.!?…:;,。！？、，]["'”’)\]]*$/;

/**
 * The words of a text, each with whether a space comes before it.
 * @param {string} text
 * @param {string} [language]
 * @returns {{text: string, space: boolean}[]}
 */
export function words(text, language) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!JOINED.test(clean)) return clean.split(" ").map(text => ({text, space: true}));
  // Thai, Chinese and Japanese have no spaces: the punctuation goes with the word before.
  const list = [];
  let gap = false;
  for (const {segment, isWordLike} of new Intl.Segmenter(language, {granularity: "word"}).segment(
    clean,
  )) {
    if (segment === " ") {
      gap = true;
      continue;
    }
    if (!isWordLike && list.length) list.at(-1).text += segment;
    else list.push({text: segment, space: gap});
    gap = false;
  }
  return list;
}

/** How long a word takes to say, compared with others. Digits take longer than to write. */
const weight = word =>
  [...word].reduce(
    (n, c) => n + (/\d/.test(c) ? 3 : /[\p{L}\p{M}]/u.test(c) ? (JOINED.test(c) ? 2.5 : 1) : 0),
    0.8,
  );

/**
 * When each word is said.
 * @param {any[]} list From `words`
 * @param {number[][]} segments Where there is voice: [[from, to], …]
 * @returns {any[]} The same words, with `from` and `to`
 */
export function align(list, segments) {
  if (!list.length || !segments.length) return [];
  const total = segments.reduce((s, [a, b]) => s + b - a, 0);
  const weights = list.map(w => weight(w.text));
  const sum = weights.reduce((a, b) => a + b, 0);
  let run = 0;
  const ends = weights.map(w => (run += w) / sum);
  // Each silence should fall at a comma or full stop near where it is expected.
  const anchors = [[0, 0]];
  let voiced = 0;
  for (const [a, b] of segments.slice(0, -1)) {
    voiced += (b - a) / total;
    const found = ends
      .map((e, i) => [Math.abs(e - voiced), e, i])
      .filter(([d, e, i]) => STOP.test(list[i].text) && d < 0.15 && e > anchors.at(-1)[0] && e < 1)
      .sort((x, y) => x[0] - y[0])[0];
    if (found) anchors.push([found[1], voiced]);
  }
  anchors.push([1, 1]);
  // From how much of the text to how much of the voice, between anchors.
  const spoken = e => {
    const i = Math.max(
      1,
      anchors.findIndex(a => e <= a[0] + 1e-9),
    );
    const [x0, y0] = anchors[i - 1];
    const [x1, y1] = anchors[i];
    return y0 + ((y1 - y0) * (e - x0)) / (x1 - x0);
  };
  // From how much of the voice to a second of the file, jumping over the silences.
  const clock = (k, start) => {
    let left = k * total;
    for (const [i, [a, b]] of segments.entries()) {
      if (left < b - a - (start ? 1e-6 : -1e-6) || i === segments.length - 1) {
        return Math.min(b, a + left);
      }
      left -= b - a;
    }
  };
  return list.map((w, i) => ({
    ...w,
    from: clock(spoken(i ? ends[i - 1] : 0), true),
    to: clock(spoken(ends[i]), false),
  }));
}

/**
 * Words that are read at once: short, and never across a full stop or a silence.
 * @param {any[]} list
 * @param {number} [most] Characters
 * @returns {{from: number, to: number, words: any[]}[]}
 */
export function group(list, most = 24) {
  const groups = [];
  let length = 0;
  for (const w of list) {
    const now = groups.at(-1);
    const last = now?.at(-1);
    if (
      !now ||
      w.cue !== last.cue ||
      STOP.test(last.text) ||
      w.from - last.to > 0.35 ||
      length + w.text.length + 1 > most ||
      now.length === 5
    ) {
      groups.push([w]);
      length = w.text.length;
    } else {
      now.push(w);
      length += w.text.length + 1;
    }
  }
  // A word alone at the end of a phrase would flash.
  for (let i = groups.length - 1; i > 0; i--) {
    if (
      groups[i].length === 1 &&
      groups[i - 1].length > 2 &&
      groups[i][0].cue === groups[i - 1][0].cue &&
      !STOP.test(groups[i - 1].at(-1).text) &&
      groups[i][0].from - groups[i - 1].at(-1).to < 0.35
    ) {
      groups[i].unshift(groups[i - 1].pop());
    }
  }
  return groups.map((g, i) => ({
    from: g[0].from,
    to: Math.min(groups[i + 1]?.[0].from ?? Infinity, g.at(-1).to + 0.3),
    words: g.map(({text, space, from, to}) => ({text, space, from, to})),
  }));
}

/**
 * Reads SRT or WebVTT.
 * @param {string} text
 * @returns {{from: number, to: number, text: string}[]}
 */
export function subtitles(text) {
  const seconds = s =>
    s
      .trim()
      .replace(",", ".")
      .split(":")
      .reduce((a, b) => a * 60 + Number(b), 0);
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .flatMap(block => {
      const lines = block.split("\n");
      const i = lines.findIndex(l => l.includes("-->"));
      if (i < 0) return [];
      const [from, to] = lines[i].split("-->").map(s => seconds(s.trim().split(/\s/)[0]));
      const said = lines
        .slice(i + 1)
        .join(" ")
        .replace(/[<>]/g, "")
        .replace(/\{[^}]*\}/g, "")
        .trim();
      return said && to > from ? [{from, to, text: said}] : [];
    });
}

/**
 * The words of a subtitle file, each inside the time of its cue.
 * @param {any[]} cues
 * @param {string} [language]
 */
export const fromSubtitles = (cues, language) =>
  cues.flatMap((c, cue) =>
    align(words(c.text, language), [[c.from, c.to]]).map(w => ({...w, cue})),
  );
