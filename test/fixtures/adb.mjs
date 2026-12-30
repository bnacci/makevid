#!/usr/bin/env node
// Stands in for adb: one screen that turns green when touched. Keeps a log.
import {appendFileSync, existsSync, readFileSync} from "node:fs";
import {deflateSync, crc32} from "node:zlib";
const args = process.argv.slice(2);
const log = process.env.FAKE_ADB_LOG;
if (args[0] === "-s") args.splice(0, 2);
const seen = existsSync(log) ? readFileSync(log, "utf8") : "";
const line = args.join(" ");
if (line === "devices") console.log("List of devices attached\nemulator-5554\tdevice\n");
else if (line.includes("screencap")) {
  const w = 1080;
  const h = 2400;
  const colour = [
    40 * (seen.match(/input text/g)?.length ?? 0),
    /input tap/.test(seen) ? 160 : 20,
    60,
  ];
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.concat([Buffer.from([0]), Buffer.concat(Array(w).fill(Buffer.from(colour)))]);
  process.stdout.write(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", head),
      chunk("IDAT", deflateSync(Buffer.concat(Array(h).fill(row)))),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
} else if (line.includes("uiautomator")) {
  process.stdout.write(readFileSync(new URL("./android.xml", import.meta.url)));
} else appendFileSync(log, `${line}\n`);
