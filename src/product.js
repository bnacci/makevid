// What is already known of a product: its screens, how to get to each one and what it proves. The
// second video of a product starts from here instead of from its home page.
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import * as z from "zod/v4";
import {home, Name} from "./spec.js";

/** Days after which a product may have changed. */
const OLD = 45;

/** One screen, or one thing that the product does. */
export const Screen = z.strictObject({
  name: z.string().min(1).max(60),
  where: z
    .string()
    .max(200)
    .optional()
    .describe("Address, or the steps to get there. Without tokens or anything after a ?"),
  shows: z.string().max(200).optional().describe("What changes there when it works"),
  good: z.string().max(200).optional().describe("What it is good for in a video, or why it is not"),
});

const root = () => join(home(), ".products");
const file = name => join(root(), `${Name.parse(name)}.json`);

/** Names of the products that are known. */
export const products = () =>
  existsSync(root())
    ? readdirSync(root())
        .filter(f => f.endsWith(".json"))
        .map(f => f.slice(0, -5))
    : [];

/**
 * What is known of a product.
 * @param {string} name
 * @returns {{name: string, hosts: string[], facts: string[], screens: any[], seen: string}}
 */
export function product(name) {
  if (!existsSync(file(name))) {
    throw new Error(`Nothing is known of "${name}". Known: ${products().join(", ") || "none"}`);
  }
  return {name, hosts: [], facts: [], screens: [], ...JSON.parse(readFileSync(file(name), "utf8"))};
}

/** An address without what may be private: the user, the query and the fragment. */
export function bare(url) {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) ? `${u.host}${u.pathname}` : "";
  } catch {
    return "";
  }
}

/**
 * The product that an address or a program belongs to, if one is known.
 * @param {string} target
 */
export function known(target) {
  const host = bare(target).split("/")[0] || target;
  if (!host) return null;
  return products()
    .map(product)
    .find(p => p.hosts.includes(host));
}

/**
 * Adds to what is known. A screen of the same name takes the place of the old one.
 * @param {string} name
 * @param {{host?: string, facts?: string[], screens?: any[], forget?: string[]}} change `forget`: names of screens that are gone
 */
export function learnProduct(name, {host, facts = [], screens = [], forget = []}) {
  const now = existsSync(file(name)) ? product(name) : {hosts: [], facts: [], screens: []};
  const today = new Date().toISOString().slice(0, 10);
  const clean = screens.map(s => {
    const {where, ...rest} = Screen.parse(s);
    // An address loses its query here too: somebody may paste one with a token.
    const short = where && /^https?:\/\//i.test(where) ? bare(where) : where;
    return {...rest, ...(short && {where: short}), seen: today};
  });
  const next = {
    hosts: [...new Set([...now.hosts, ...(host ? [bare(host).split("/")[0] || host] : [])])],
    facts: [...new Set([...now.facts, ...facts])].slice(-20),
    screens: [
      ...now.screens.filter(s => !forget.includes(s.name) && !clean.some(c => c.name === s.name)),
      ...clean,
    ].slice(-60),
    seen: today,
  };
  mkdirSync(root(), {recursive: true});
  writeFileSync(file(name), JSON.stringify(next, null, 2) + "\n");
  return product(name);
}

/** A product in words, with how old each thing is. */
export function describeProduct(p, now = Date.now()) {
  const days = d => Math.max(0, Math.round((now - Date.parse(d)) / 864e5));
  const old = p.seen && days(p.seen) > OLD;
  return [
    `${p.name}, seen ${p.seen}${old ? `, ${days(p.seen)} days ago: it may have changed, look before you trust this` : ""}`,
    ...p.facts.map(f => `- ${f}`),
    ...p.screens.map(
      s =>
        `* ${s.name}${s.where ? ` (${s.where})` : ""}${s.shows ? `: ${s.shows}` : ""}${s.good ? `. ${s.good}` : ""}`,
    ),
  ].join("\n");
}
