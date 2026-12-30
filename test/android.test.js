// The commands sent to a phone, with a stand-in for adb. The real one runs in
// CI on an emulator (test/emulator.mjs).
import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {after, test} from "node:test";
import {fileURLToPath} from "node:url";
import {openAndroid} from "../src/drivers/phone.js";
import {Session} from "../src/recorder.js";

const dir = mkdtempSync(join(tmpdir(), "makevid-android-"));
const log = join(dir, "adb.log");
after(() => rmSync(dir, {recursive: true, force: true}));

test(
  "taps, types and records a phone",
  {skip: process.platform === "win32" && "the stand-in is a script"},
  async () => {
    Object.assign(process.env, {
      MAKEVID_ADB: fileURLToPath(new URL("./fixtures/adb.mjs", import.meta.url)),
      FAKE_ADB_LOG: log,
    });
    await assert.rejects(() => openAndroid({app: "x; rm -rf /"}), /package name/);
    const session = new Session(await openAndroid({app: "com.example.app"}), dir);
    const seen = await session.look();
    assert.deepEqual([seen.width, seen.height], [576, 1280]);
    assert.match(seen.text, /Button "Sign in & go" \[ref=e1\]/);
    await session.start("login");
    await session.act({action: "click", text: "sign in"});
    await assert.rejects(
      () => session.act({action: "type", ref: "e2", value: "x"}),
      /never recorded/,
    );
    await session.act({action: "type", value: "it's $HOME"});
    await assert.rejects(() => session.act({action: "type", value: "olá"}), /ASCII/);
    const {device, steps} = await session.stop();
    assert.equal(device, "phone");
    assert.deepEqual(steps[1], {kind: "click", click: [160, 133], box: [53, 107, 213, 53]});
    const sent = readFileSync(log, "utf8");
    assert.match(sent, /shell input tap 300 250\n/);
    // Quoted for the phone's shell: nothing in the text is run there.
    assert.deepEqual(
      sent.split("\n").filter(l => l.includes("input text")),
      [
        "shell input text 'it'\\'''",
        "shell input text 's%s$'",
        "shell input text 'HOM'",
        "shell input text 'E'",
      ],
    );
    await session.close();
  },
);
