import "server-only";
import {codeToHtml} from "shiki";

const known = ["sh", "json", "text", "js", "toml", "yaml", "ini"];

/** Code with the colours of both themes; globals.css chooses which. */
export async function Code({code, language = "text"}: {code: string; language?: string}) {
  const html = await codeToHtml(code.replace(/\n$/, ""), {
    lang: known.includes(language) ? language : "text",
    themes: {light: "github-light-high-contrast", dark: "github-dark-dimmed"},
    defaultColor: false,
  });
  // Shiki escapes the code: what is here is its own markup.
  return <div className="code" dangerouslySetInnerHTML={{__html: html}} />;
}
