// A minimal MCP client over stdio, so the tests use makevid as an agent does.
import {spawn} from "node:child_process";
import {createInterface} from "node:readline";
import {fileURLToPath} from "node:url";
import {ffmpegPath} from "../src/tools.js";

/** `answer`, when given, is what the user does with the questions the server asks. */
export async function connect(env = {}, answer) {
  // Each test has its own MAKEVID_HOME, where the ffmpeg that setup installed is not.
  env = {MAKEVID_FFMPEG: await ffmpegPath(), ...env};
  const child = spawn(
    process.execPath,
    [fileURLToPath(new URL("../src/cli.js", import.meta.url)), "mcp"],
    {stdio: ["pipe", "pipe", "inherit"], env: {...process.env, ...env}},
  );
  const waiting = new Map();
  let id = 0;
  createInterface({input: child.stdout}).on("line", line => {
    const m = JSON.parse(line);
    if (m.method) asked(m);
    else waiting.get(m.id)?.(m);
  });
  const questions = [];
  const asked = m => {
    if (m.method !== "elicitation/create") return;
    questions.push(m.params.message);
    send({id: m.id, result: {action: answer, ...(answer === "accept" && {content: {}})}});
  };
  const send = m => child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", ...m})}\n`);
  const rpc = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, m => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
      send({id, method, params});
    });
  const hello = await rpc("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: answer ? {elicitation: {}} : {},
    clientInfo: {name: "test", version: "1"},
  });
  send({method: "notifications/initialized"});
  const call = async (name, args = {}) => {
    const r = await rpc("tools/call", {name, arguments: args});
    return {
      error: !!r.isError,
      text: r.content
        .filter(c => c.type === "text")
        .map(c => c.text)
        .join("\n"),
      images: r.content.filter(c => c.type === "image").map(c => Buffer.from(c.data, "base64")),
    };
  };
  const ok = async (name, args) => {
    const r = await call(name, args);
    if (r.error) throw new Error(`${name}: ${r.text}`);
    return r;
  };
  return {
    hello,
    questions,
    rpc,
    call,
    ok,
    close: () =>
      new Promise(resolve => {
        child.on("close", resolve);
        child.stdin.end();
      }),
  };
}
