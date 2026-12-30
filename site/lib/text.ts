/**
 * A sentence in the pieces that move one by one: words or, in Japanese, which has no spaces,
 * what the text separates with a zero-width space. Together they are the whole sentence.
 */
export const words = (sentence: string) => sentence.split(/(?<=[ \u200b])/);

/** The start of a text, up to the end of a word where the language separates them. */
export function shorten(text: string, length: number) {
  if (text.length <= length) return text;
  const space = text.lastIndexOf(" ", length);
  return `${text.slice(0, space > length / 2 ? space : length)}…`;
}
