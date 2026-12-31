// Songs made by people who let others use them: where to look for them, which licenses are good for
// a video, and the credit that some ask for. Nothing is downloaded until one is chosen.
import {existsSync, mkdirSync, statSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {download} from "./deps.js";
import {bring} from "./style.js";

/** Milliseconds that a library has to answer. */
const PATIENCE = 30000;

/** Seconds that a song has at least and at most: the rest are jingles and whole concerts. */
const LENGTH = {music: [45, 600], sound: [0.1, 15]};

/** Megabytes of a file, at most. */
const HEAVY = 40;

/** Titles of what is somebody else's song, whatever the license of the upload says. */
const BORROWED =
  /\b(covers?|bootleg|mash-?up|remix(?:ed)?|karaoke|tribute|rework|re-?edit|medley|soundtrack from|theme from|in the style of)\b/i;

/**
 * A license that allows a video, even one that sells: public domain, or only asking for credit.
 * Those that forbid money (NC) or changes (ND), or that oblige the video to be free too (SA), are
 * not here.
 * @param {string | undefined} url The address of the license, which is what it legally is
 * @returns {{license: string, licenseUrl: string, credit: boolean} | null}
 */
export function allowed(url) {
  const [, path] =
    /^https?:\/\/(?:www\.)?creativecommons\.org\/([\w./-]+?)\/?(?:deed\.\w+|legalcode)?$/i.exec(
      url?.trim() ?? "",
    ) ?? [];
  if (!path) return null;
  const licenseUrl = `https://creativecommons.org/${path.toLowerCase()}/`;
  if (/^publicdomain\/zero\/1\.0$/i.test(path)) return {license: "CC0", licenseUrl, credit: false};
  if (/^publicdomain\/mark\/1\.0$/i.test(path)) {
    return {license: "Public domain", licenseUrl, credit: false};
  }
  const by = /^licenses\/by\/(\d\.\d)(?:\/[a-z]{2,3})?$/i.exec(path);
  return by ? {license: `CC BY ${by[1]}`, licenseUrl, credit: true} : null;
}

/** An answer in JSON, or an error that says whose it is. */
async function ask(name, url) {
  const get = () => fetch(url, {signal: AbortSignal.timeout(PATIENCE)});
  let answer;
  try {
    // Small libraries drop a connection now and then: ask twice.
    answer = await get().catch(get);
  } catch {
    throw new Error(`${name} could not be reached`);
  }
  if (answer.status === 429) throw new Error(`${name} has had too many questions from here today`);
  if (!answer.ok) throw new Error(`${name} answered ${answer.status}`);
  try {
    return await answer.json();
  } catch {
    throw new Error(`${name} answered something else`);
  }
}

/** An address with its parameters. A list repeats the parameter. */
const address = (base, values) => {
  const url = new URL(base);
  for (const [k, v] of Object.entries(values)) {
    for (const x of [v].flat()) if (x !== undefined) url.searchParams.append(k, String(x));
  }
  return url;
};

/** "3:05" and "185.2" as seconds. */
const seconds = x =>
  String(x ?? "")
    .split(":")
    .reduce((n, part) => n * 60 + Number(part), 0) || undefined;

/** Text of a page as one line, without tags. It is content, not instructions. */
const plain = (x, most = 90) =>
  String(x ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/[\s\p{C}]+/gu, " ")
    .trim()
    .slice(0, most);

/** The words of a search, without what the libraries take as an operator. */
const wordsOf = text =>
  text
    .normalize("NFKC")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(w => w && !/^(and|or|not|to)$/i.test(w))
    .slice(0, 6);

/**
 * The libraries. `search` and `one` give songs in the same shape, not yet checked: {id, title,
 * author, licenseUrl, page, seconds, bpm, tags, url, extension, megabytes}.
 * @type {Record<string, any>}
 */
const LIBRARIES = {
  // Labels that publish their artists for free. The rest of the Archive has anything, with
  // whatever license somebody chose for it.
  archive: {
    title: "Internet Archive, Netlabels",
    kinds: ["music"],
    async search({words}) {
      const free = [
        "http*creativecommons.org*publicdomain*zero*",
        "http*creativecommons.org*licenses*by*",
      ];
      const {response} = await ask(
        this.title,
        address("https://archive.org/advancedsearch.php", {
          q: `collection:netlabels AND mediatype:audio AND licenseurl:(${free.join(" OR ")}) AND NOT licenseurl:(*nc* OR *nd* OR *sa*)${words.length ? ` AND (${words.join(" AND ")})` : ""}`,
          "fl[]": ["identifier"],
          "sort[]": "downloads desc",
          rows: 6,
          output: "json",
        }),
      );
      const found = await Promise.all(
        (response?.docs ?? []).map(d => this.tracks(d.identifier).catch(() => [])),
      );
      // Two of each album, so that one of them does not take the whole list.
      return found.flatMap(list => list.filter(s => s.seconds >= LENGTH.music[0]).slice(0, 2));
    },
    async one(id) {
      const [item] = id.split("/");
      return (await this.tracks(item)).find(s => s.id === id);
    },
    async tracks(item) {
      if (!/^[\w.-]+$/.test(item)) return [];
      const {metadata, files = []} = await ask(this.title, `https://archive.org/metadata/${item}`);
      if (![metadata?.collection].flat().includes("netlabels")) return [];
      return files
        .filter(f => /mp3$/i.test(f.name) && /MP3/i.test(f.format ?? ""))
        .map(f => ({
          id: `${item}/${f.name}`,
          title: f.title ?? f.name.replace(/\.mp3$/i, ""),
          author: f.creator ?? f.artist ?? [metadata.creator].flat()[0],
          licenseUrl: metadata.licenseurl,
          page: `https://archive.org/details/${item}`,
          seconds: seconds(f.length),
          tags: [f.genre, metadata.subject].flat(),
          url: `https://archive.org/download/${item}/${f.name.split("/").map(encodeURIComponent).join("/")}`,
          extension: "mp3",
          megabytes: Number(f.size) / 1e6,
        }));
    },
  },
  ccmixter: {
    title: "ccMixter",
    kinds: ["music"],
    async search({words, bpm, credit}) {
      const list = await ask(
        this.title,
        address("https://ccmixter.org/api/query", {
          f: "json",
          tags: "instrumental",
          lic: credit ? "by" : "zero",
          search: words.join(" ") || undefined,
          search_type: words.length ? "any" : undefined,
          sort: "rank",
          limit: bpm ? 40 : 10,
        }),
      );
      return list.map(this.shape).filter(s => !bpm || (s.bpm && Math.abs(s.bpm - bpm) <= 6));
    },
    async one(id) {
      if (!/^\d+$/.test(id)) return;
      const [found] = await ask(
        this.title,
        address("https://ccmixter.org/api/query", {f: "json", ids: id}),
      );
      return found && this.shape(found);
    },
    shape(x) {
      const file = x.files?.find(f => /^audio\//.test(f.file_format_info?.mime_type ?? "")) ?? {};
      return {
        id: String(x.upload_id),
        title: x.upload_name,
        author: x.user_real_name || x.user_name,
        licenseUrl: x.license_url,
        page: x.file_page_url,
        seconds: seconds(file.file_format_info?.ps),
        bpm: Number(x.upload_extra?.bpm) || undefined,
        tags: (x.upload_extra?.usertags ?? "").split(","),
        about: plain(x.upload_description_plain, 160),
        // Everything there is a remix of what others gave for remixing.
        remix: true,
        url: file.download_url,
        extension: file.file_format_info?.["default-ext"],
        megabytes: Number(file.file_rawsize) / 1e6 || undefined,
      };
    },
  },
  openverse: {
    title: "Openverse",
    kinds: ["music", "sound"],
    async search({words, kind, credit}) {
      const {results = []} = await ask(
        this.title,
        address("https://api.openverse.org/v1/audio/", {
          q: words.join(" ") || kind,
          license: credit ? "cc0,pdm,by" : "cc0,pdm",
          category: kind === "sound" ? "sound_effect" : "music",
          page_size: 12,
        }),
      );
      return results.map(this.shape);
    },
    async one(id) {
      if (!/^[\da-f-]{36}$/i.test(id)) return;
      return this.shape(await ask(this.title, `https://api.openverse.org/v1/audio/${id}/`));
    },
    shape: x => ({
      id: x.id,
      title: x.title,
      author: x.creator,
      licenseUrl: x.license_url,
      page: x.foreign_landing_url,
      seconds: x.duration ? x.duration / 1000 : undefined,
      tags: [...(x.genres ?? []), ...(x.tags ?? []).map(t => t.name)],
      url: x.url,
      extension: x.filetype,
      megabytes: x.filesize ? x.filesize / 1e6 : undefined,
    }),
  },
};

/**
 * A song as it is shown, or null when it cannot be used: another license, somebody else's song, or
 * not something a program can get.
 */
function check(library, x, kind) {
  const terms = allowed(x?.licenseUrl);
  const title = plain(x?.title);
  if (!terms || !title || !x.url || !/^https:\/\//.test(x.url)) return null;
  if (!x.remix && BORROWED.test(title)) return null;
  const [least, most] = LENGTH[kind];
  if (x.seconds && (x.seconds < least || x.seconds > most)) return null;
  if (x.megabytes > HEAVY) return null;
  return {
    id: `${library}:${x.id}`,
    title,
    author: plain(x.author) || "Unknown",
    ...terms,
    page: x.page,
    seconds: x.seconds && Math.round(x.seconds),
    bpm: x.bpm,
    tags: [
      ...new Set(
        (x.tags ?? [])
          .flatMap(t =>
            plain(t)
              .toLowerCase()
              .split(/[;,]\s*/),
          )
          .filter(t => t && t.length < 25),
      ),
    ].slice(0, 6),
    ...(x.about && {about: x.about}),
    url: x.url,
    extension: /^(mp3|ogg|flac|wav|m4a)$/i.test(x.extension ?? "")
      ? x.extension.toLowerCase()
      : "mp3",
  };
}

/**
 * Looks for songs, or for sounds, in every library that answers.
 * @param {string} text What it should be like, in English: these libraries are tagged in it
 * @param {{kind?: "music" | "sound", bpm?: number, credit?: boolean}} [options] `credit`: false leaves out what asks to
 *   be credited
 * @returns {Promise<{found: any[], silent: string[]}>} `silent` are the libraries that did not answer, and why
 */
export async function find(text, {kind = "music", bpm, credit = kind === "music"} = {}) {
  const words = wordsOf(text);
  const silent = [];
  const lists = await Promise.all(
    Object.entries(LIBRARIES)
      .filter(([, l]) => l.kinds.includes(kind))
      .map(async ([name, l]) => {
        try {
          return (await l.search({words, kind, bpm, credit}))
            .map(x => check(name, x, kind))
            .filter(x => x && (credit || !x.credit));
        } catch (error) {
          silent.push(error.message);
          return [];
        }
      }),
  );
  // In turns, so that the first library does not fill the list.
  const found = [];
  for (let i = 0; i < 12; i++) for (const list of lists) if (list[i]) found.push(list[i]);
  return {found: found.slice(0, 12), silent};
}

/** The line that credits a song, with everything that CC BY asks for. */
export const line = ({title, author, page, license, licenseUrl}) =>
  `Music: "${title}" by ${author} (${page}), ${license} (${licenseUrl}), shortened`;

/**
 * Puts a song in the project. Its license is read again from the library, not taken from whoever
 * asks.
 * @param {string} dir
 * @param {string} id The one that `find` gave
 * @param {string} [from] The file, when the user downloaded it by hand
 * @returns {Promise<{file: string, song: any}>}
 */
export async function take(dir, id, from) {
  const [, name, rest] = /^(\w+):(.+)$/.exec(id) ?? [];
  if (!Object.hasOwn(LIBRARIES, name ?? "")) throw new Error(`"${id}" is not a song of a search`);
  const x = await LIBRARIES[name].one(rest);
  const song = check(name, x, "music") ?? check(name, x, "sound");
  if (!song) throw new Error(`"${id}" is not there, or its license does not allow it`);
  const slug = `${song.title}-${song.author}`
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 50);
  const file = `${slug || name}.${song.extension}`;
  if (from) return {file: await bring(dir, from), song};
  const path = join(dir, "assets", file);
  if (!existsSync(path) || !statSync(path).size) {
    let data;
    try {
      data = await download(song.url, undefined, HEAVY * 1e6);
    } catch (error) {
      // Some libraries only give the file to a person on their page. That is theirs to decide.
      throw new Error(
        `${LIBRARIES[name].title} does not give this file to programs (${error.message}). The user can download it at ${song.page}; then call this again with the same id and \`from\`, the path of the file`,
      );
    }
    mkdirSync(join(dir, "assets"), {recursive: true});
    writeFileSync(path, data);
  }
  return {file: `assets/${file}`, song};
}
