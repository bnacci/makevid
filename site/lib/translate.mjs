// The documentation in other languages. The English text is the source, and a translation belongs
// to one piece of it: a paragraph, a title, an item of a list or a cell of a table. When the
// English changes, only that piece goes back to English, until somebody translates it again.
// The site uses this to show a page, and scripts/sync.mjs to find what is missing.

/** The marks at the start of a line that are not text: quotes, titles and lists. */
const MARKS = /^(\s*(?:> ?)*(?:#{1,6} |[-*] |\d+\. )?)(.*)$/;

/** What only says names, code or addresses is the same in every language. */
const speaks = text =>
  /\p{L}{2}/u.test(
    text
      .replace(/`[^`]*`/g, "")
      .replace(/\]\([^)]*\)/g, "]")
      .replace(/https?:\S+/g, ""),
  );

/** The id that GitHub gives to a title, so that links written for it work here. */
export const anchor = title =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/**
 * Passes each piece of text of a page through `change`. Code stays as it is.
 * @param {string} markdown
 * @param {(text: string) => string} change
 */
function each(markdown, change) {
  let code = false;
  return markdown
    .split("\n")
    .map(line => {
      if (/^\s*```/.test(line)) code = !code;
      if (code || /^\s*(```|<!--|\|[\s|:-]+\|$)/.test(line) || !line.trim()) return line;
      if (line.startsWith("|")) {
        return line
          .split(/(?<!\\)\|/)
          .map(cell => (speaks(cell) ? ` ${change(cell.trim())} ` : cell))
          .join("|");
      }
      const [, marks, text] = /** @type {RegExpExecArray} */ (MARKS.exec(line));
      if (!speaks(text)) return line;
      const changed = change(text);
      // Links go to the English title of a section, whatever the language it is shown in.
      return (
        marks + changed + (marks.endsWith("# ") && changed !== text ? ` {#${anchor(text)}}` : "")
      );
    })
    .join("\n");
}

/** The pieces of a page that have something to translate. */
export function pieces(markdown) {
  const found = new Set();
  each(markdown, text => {
    found.add(text);
    return text;
  });
  return [...found];
}

/** A page with the pieces that `dictionary` has. */
export const translate = (markdown, dictionary) =>
  each(markdown, text => (Object.hasOwn(dictionary, text) ? dictionary[text] : text));

/** The code and the addresses in a text, which a translation keeps. */
const fixed = text =>
  [...text.matchAll(/`[^`]*`|\]\(([^)]*)\)/g)]
    .map(m => m[1] ?? m[0])
    .sort()
    .join("\n");

/** Whether a translation lost or changed code or an address of the original. */
export const broken = (text, translated) => fixed(text) !== fixed(translated);
