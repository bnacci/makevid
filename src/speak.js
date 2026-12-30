// A voice for the narration, with what the computer already has. Nothing is
// installed and the text does not leave it.
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join} from "node:path";
import {run} from "./tools.js";

const SAPI = "$ErrorActionPreference='Stop';[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;";
const powershell = (script, env) => run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", SAPI + script], {env: {...process.env, ...env}});
const ENGINES = {
  darwin: {
    // Luciana             pt_BR    # Olá, meu nome é Luciana.
    voices: async () => (await run("say", ["-v", "?"])).stdout.split("\n").flatMap(l => { const m = l.match(/^(.+?)\s+([a-z]{2,3}[_-]\w+)\s+#/); return m ? [{name: m[1], language: m[2].replace("_", "-")}] : []; }),
    say: (file, to, voice) => run("say", ["-v", voice.name, "-f", file, "-o", to, "--file-format=WAVE", "--data-format=LEI16@22050"]),
  },
  win32: {
    voices: async () => (await powershell("$s.GetInstalledVoices()|Where-Object Enabled|ForEach-Object{$_.VoiceInfo.Name+'|'+$_.VoiceInfo.Culture.Name}")).stdout.split(/\r?\n/).filter(Boolean).map(l => { const [name, language] = l.split("|"); return {name, language}; }),
    say: (file, to, voice) => powershell("$s.SelectVoice($env:MAKEVID_VOICE);$s.SetOutputToWaveFile($env:MAKEVID_TO);$s.Speak([IO.File]::ReadAllText($env:MAKEVID_TEXT,[Text.Encoding]::UTF8));$s.Dispose()", {MAKEVID_VOICE: voice.name, MAKEVID_TO: to, MAKEVID_TEXT: file}),
  },
  linux: {
    // " 5  pt-br           --/M      Portuguese_(Brazil) roa/pt-BR            (pt 5)"
    voices: async () => (await run("espeak-ng", ["--voices"])).stdout.split("\n").slice(1).flatMap(l => { const [, language, , name] = l.trim().split(/\s+/); return name ? [{name, language}] : []; }),
    say: (file, to, voice) => run("espeak-ng", ["-v", voice.language, "-s", "160", "-f", file, "-w", to]),
  },
};
const OTHERS = "Other ways, in this order: a text-to-speech tool that you have, or one that the user already pays for; one that you find and propose, saying what it costs, what it installs and where the text goes; or a recording of the user's own voice. Bring the file with add_file and name it in the scene's voice.file";

export async function voices() {
  try { return await ENGINES[process.platform].voices(); } catch (error) {
    if (process.platform === "linux" && error.code === "ENOENT") throw new Error(`This computer has no program that speaks. The user can install a simple one, which sounds robotic: sudo apt install espeak-ng. ${OTHERS}`);
    throw new Error(`The computer's voices could not be used: ${error.message.split("\n")[0]}. ${OTHERS}`);
  }
}

/** The voice asked for, or one that speaks the language. */
export function choose(list, language, name) {
  const plain = s => s.toLowerCase().replace("_", "-"), wanted = plain(language);
  if (name) {
    const found = list.find(v => plain(v.name) === plain(name));
    if (!found) throw new Error(`There is no voice "${name}" here. Voices for ${language}: ${list.filter(v => plain(v.language).startsWith(wanted.slice(0, 2))).map(v => v.name).join(", ") || "none"}`);
    return found;
  }
  const found = list.find(v => plain(v.language) === wanted) ?? list.find(v => plain(v.language).split("-")[0] === wanted.split("-")[0]);
  if (!found) throw new Error(`No voice of this computer speaks ${language}. The user can add one in the system's settings. ${OTHERS}`);
  return found;
}

export async function speak(text, to, {language = "en", voice} = {}) {
  const chosen = choose(await voices(), language, voice), work = mkdtempSync(join(tmpdir(), "makevid-voice-"));
  try {
    const file = join(work, "text.txt");
    writeFileSync(file, text);
    mkdirSync(dirname(to), {recursive: true});
    await ENGINES[process.platform].say(file, to, chosen);
  } finally { rmSync(work, {recursive: true, force: true}); }
  return chosen;
}
