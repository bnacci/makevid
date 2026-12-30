// Makes the example of the landing page: renders examples/locdev in each language and takes
// from it the frames, the layers of one frame, the times of the scenes and the sound wave.
//
//   node site/scripts/demo.mjs [language…]     without a language, all of them. It needs what
//                                             makevid itself needs: a browser and ffmpeg
import {execFileSync} from "node:child_process";
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {ENGINE, plan, render} from "../../src/render.js";
import {ffmpegPath, launchBrowser} from "../../src/tools.js";
import {save} from "../../src/spec.js";

const site = fileURLToPath(new URL("..", import.meta.url));
const example = fileURLToPath(new URL("../../examples/locdev", import.meta.url));

/** The texts of each scene in each language, in order. The example itself is in Portuguese. */
const TEXTS = {
  en: [
    {lines: ["The webhook", "failed.", "Now what?"]},
    {text: "The new version is out"},
    {title: "Webhooks", text: "See what arrived, fix it, resend it"},
    {title: "Local S3", text: "Uploads and signed links, no account"},
    {title: "Subdomains", text: "In Next.js, Django, Express and more"},
    {title: "Packages", text: "Reported malware stays out"},
    {title: "On mobile", text: "LocDev Mobile, soon on Google Play"},
    {words: ["Free.", "Open source.", "Local."]},
    {text: "Download for Linux, macOS and Windows"},
  ],
  "pt-BR": [],
  es: [
    {lines: ["El webhook", "falló.", "¿Y ahora?"]},
    {text: "Ya salió la nueva versión"},
    {title: "Webhooks", text: "Mira qué llegó, corrige y reenvía"},
    {title: "S3 local", text: "Subidas y enlaces firmados, sin cuenta"},
    {title: "Subdominios", text: "En Next.js, Django, Express y más"},
    {title: "Paquetes", text: "El malware reportado no entra"},
    {title: "En el móvil", text: "LocDev Mobile, pronto en Google Play"},
    {words: ["Gratis.", "Código abierto.", "Local."]},
    {text: "Descárgalo para Linux, macOS y Windows"},
  ],
  ja: [
    {lines: ["Webhook が", "失敗した。", "どうする？"]},
    {text: "新バージョン公開"},
    {title: "Webhook", text: "届いた内容を見て、直して、再送"},
    {title: "ローカル S3", text: "アップロードも署名付きURLも登録不要"},
    {title: "サブドメイン", text: "Next.js、Django、Express などで"},
    {title: "パッケージ", text: "報告済みのマルウェアを防ぐ"},
    {title: "モバイルでも", text: "LocDev Mobile、近日 Google Play に"},
    {words: ["無料。", "オープンソース。", "ローカル。"]},
    {text: "Linux、macOS、Windows でダウンロード"},
  ],
};

/** Scene whose frame is taken apart in layers, and how long before its end. */
const APART = {scene: 2, before: 0.7};

/** The same frame as it is and after requests: another colour, and the other two formats. */
const CHANGES = {
  original: {},
  blue: {theme: {accent: "#2F6BFF"}},
  square: {format: "square"},
  horizontal: {format: "horizontal"},
};

/** The layers of the drawing, by the ids they have in engine/stage.html. */
const LAYERS = {bg: ["bg", "behind"], screen: ["stage3d"], title: ["heads"], pointer: ["pointer"]};

const ffmpeg = await ffmpegPath();
const run = args =>
  execFileSync(ffmpeg, ["-v", "error", "-y", ...args], {maxBuffer: 1 << 28, stdio: "pipe"});

/** The loudest sample of each of `count` slices of the sound, from 0 to 1, quiet parts spread. */
function wave(file, count) {
  const raw = run(["-i", file, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"]);
  const samples = new Int16Array(raw.buffer, raw.byteOffset, raw.length >> 1);
  const size = Math.floor(samples.length / count);
  const loud = Array.from({length: count}, (_, i) => {
    const part = samples.subarray(i * size, (i + 1) * size);
    return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / size);
  });
  const top = Math.max(...loud);
  return loud.map(v => Number(Math.max(0.05, (v / top) ** 1.8).toFixed(2)));
}

/** The page that draws a video, ready for any second of it. */
async function stage(dir, video) {
  const {timeline} = await plan(dir, video);
  const sizes = {vertical: [1080, 1920], square: [1080, 1080], horizontal: [1920, 1080]};
  const [width, height] = sizes[video.format];
  const page = await browser.newPage({viewport: {width, height}});
  const url = pathToFileURL(join(ENGINE, "stage.html"));
  url.search = String(
    new URLSearchParams({engine: pathToFileURL(ENGINE).href, frames: "file:///"}),
  );
  await page.goto(url.href);
  await page.evaluate(
    async ([href, timeline]) => {
      document.head.append(Object.assign(document.createElement("base"), {href}));
      await window.setup(timeline);
    },
    [pathToFileURL(dir + "/").href, timeline],
  );
  return {timeline, page};
}

// The recording itself, before and after its click.
mkdirSync(join(site, "public/demo"), {recursive: true});
for (const i of [0, 1])
  run([
    ...["-i", join(example, `screens/webhooks-${i}.jpg`), "-quality", "82"],
    join(site, `public/demo/recording-${i}.webp`),
  ]);

const chosen = process.argv.slice(2);
const unknown = chosen.filter(lang => !(lang in TEXTS));
if (unknown.length) throw new Error(`No texts for ${unknown.join(", ")} in TEXTS`);

const work = mkdtempSync(join(tmpdir(), "makevid-demo-"));
const file = join(site, "content/demo.json");
const data = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const browser = await launchBrowser({args: ["--allow-file-access-from-files"]});
try {
  for (const [lang, texts] of Object.entries(TEXTS)) {
    if (chosen.length && !chosen.includes(lang)) continue;
    const video = JSON.parse(readFileSync(join(example, "video.json"), "utf8"));
    video.language = lang;
    texts.forEach((text, i) => Object.assign(video.scenes[i], text));
    const dir = join(work, lang);
    execFileSync("cp", ["-r", example, dir]);
    save(dir, video);
    const out = join(site, "public/demo", lang);
    mkdirSync(out, {recursive: true});

    const mp4 = join(dir, "full.mp4");
    await render(dir, {file: mp4});
    // A key frame every half second, so that dragging the playhead is immediate.
    const small = "-vf scale=720:-2 -c:v libx264 -preset slow -crf 29 -pix_fmt yuv420p -g 15";
    run([
      "-i",
      mp4,
      ...small.split(" "),
      ..."-c:a aac -b:a 96k -movflags +faststart".split(" "),
      join(out, "video.mp4"),
    ]);

    const {timeline, page} = await stage(dir, video);
    const shot = async (name, t, width, ids, on = page) => {
      await on.evaluate(
        ([t, ids]) => {
          window.render(t);
          const world = document.querySelector("#world");
          for (const part of world.children)
            part.style.visibility = !ids || ids.includes(part.id) ? "" : "hidden";
          if (ids)
            for (const e of [document.documentElement, document.body, world])
              e.style.background = "transparent";
        },
        [t, ids],
      );
      const png = join(dir, "shot.png");
      await on.screenshot({path: png, omitBackground: Boolean(ids)});
      run([
        "-i",
        png,
        "-vf",
        `scale=${width}:-2:flags=lanczos`,
        "-quality",
        "84",
        join(out, `${name}.webp`),
      ]);
    };
    for (const [i, s] of timeline.scenes.entries())
      await shot(`scene-${i}`, (s.a + s.b) / 2 + 0.4, 270);
    const apart = timeline.scenes[APART.scene];
    await shot("poster", timeline.scenes[1].b - 0.6, 720);
    for (const [name, ids] of Object.entries(LAYERS))
      await shot(name, apart.b - APART.before, 720, ids);
    await page.close();
    for (const [name, change] of Object.entries(CHANGES)) {
      const theme = {...video.theme, ...change.theme};
      const other = await stage(dir, {...video, ...change, theme});
      const t = other.timeline.scenes[APART.scene].b - APART.before;
      await shot(name, t, name === "horizontal" ? 1280 : 720, undefined, other.page);
      await other.page.close();
    }

    data[lang] = {
      seconds: timeline.seconds,
      scenes: timeline.scenes.map((s, i) => ({
        type: s.type,
        name: s.title ?? s.name ?? (s.lines ?? s.words).join(" "),
        from: s.a,
        to: s.b,
        clicks: (s.clicks ?? []).map(([at]) => Number((s.a + at).toFixed(2))),
        source: video.scenes[i],
      })),
      wave: wave(mp4, 150),
    };
  }
} finally {
  await browser.close();
  rmSync(work, {recursive: true, force: true});
}
writeFileSync(file, JSON.stringify(data) + "\n");
