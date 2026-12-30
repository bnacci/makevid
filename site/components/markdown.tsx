import Link from "next/link";
import type {ReactNode} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {anchor, resolveLink} from "@/lib/docs";
import {Code} from "./code";
import {CopyButton} from "./controls";
import type {Words} from "@/lib/words";

const textOf = (node: ReactNode): string => {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node)
    return textOf((node.props as {children?: ReactNode}).children);
  return "";
};

/** A page of the documentation, or the notes of a version. */
export function Markdown({
  text,
  version,
  lang,
  words,
}: {
  text: string;
  version: string;
  lang: string;
  words: Words;
}) {
  const heading = (Tag: "h2" | "h3") =>
    function Heading({children}: {children?: ReactNode}) {
      const id = anchor(textOf(children));
      return (
        <Tag id={id}>
          <a href={`#${id}`}>{children}</a>
        </Tag>
      );
    };
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: heading("h2"),
          h3: heading("h3"),
          a({href = "", children}) {
            const to = resolveLink(href, version, lang);
            return to.startsWith("/") ? (
              <Link href={to}>{children}</Link>
            ) : (
              <a href={to}>{children}</a>
            );
          },
          table: ({children}) => (
            // A region that scrolls must also be reachable with the keyboard.
            <div className="table" tabIndex={0}>
              <table>{children}</table>
            </div>
          ),
          pre({node}) {
            const child = node?.children[0];
            if (child?.type !== "element") return null;
            const code = child.children.map(part => ("value" in part ? part.value : "")).join("");
            const [name = ""] = [child.properties.className].flat() as string[];
            return (
              <div className="block">
                <Code code={code} language={name.replace("language-", "")} />
                <CopyButton text={code.trim()} label={words.hero.copy} done={words.hero.copied} />
              </div>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
