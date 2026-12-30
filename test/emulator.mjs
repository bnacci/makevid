// Films a real Android emulator or iOS simulator that is already running:
//   node test/emulator.mjs android|ios
import assert from "node:assert/strict";
import {join, resolve} from "node:path";
import {openAndroid, openIOS} from "../src/drivers/phone.js";
import {contactSheet, Session} from "../src/recorder.js";

const ios = process.argv[2] === "ios";
const dir = resolve("out", ios ? "ios" : "android");
const session = new Session(
  await (ios
    ? openIOS({app: "com.apple.Preferences"})
    : openAndroid({app: "com.android.settings"})),
  dir,
);
const seen = await session.look();
console.log(seen.width, seen.height, seen.text.slice(0, 1500));
assert.ok(seen.height > seen.width && seen.height <= 1280);
await session.start("settings");
await session.act({action: "scroll"});
const tree = (await session.look()).text;
const can = !tree.startsWith("No element list");
if (can) {
  await session.act({
    action: "click",
    text: ios ? "Screen Time" : tree.match(/TextView "(\w+)"/)[1],
  });
}
if (!ios) await session.act({action: "back"});
const recording = await session.stop();
console.log(JSON.stringify(recording.steps), (await contactSheet(dir, "settings", recording)).file);
assert.ok(recording.steps.filter(s => s.image).length >= 2);
if (can) assert.ok(recording.steps.some(s => s.click));
await session.close();
console.log(`ok, ${can ? "with" : "without"} elements: ${join(dir, "screens")}`);
