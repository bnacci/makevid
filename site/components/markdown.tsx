import {useTranslations} from "next-intl";
import type {ReactNode} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {Link} from "@/i18n/navigation";
import {resolveLink} from "@/lib/docs";
import {anchor} from "@/lib/translate.mjs";
import {Code} from "./code";
import {CopyButton} from "./controls";
import {ScrollArea} from "./ui/scroll-area";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "./ui/table";

interface Node {
  type: string;
  value?: string;
  children?: Node[];
  data?: {hProperties?: {id: string}};
}
const textOf = (node: Node): string => node.value ?? node.children?.map(textOf).join("") ?? "";

/** The id of each title: the one written after it, as `{#id}`, or the one GitHub would give. */
const headingIds = () => (page: Node) => {
  for (const heading of page.children ?? []) {
    if (heading.type !== "heading") continue;
    const last = heading.children?.at(-1);
    const written = / \{#(.+)\}$/.exec(last?.value ?? "");
    if (last?.value && written) last.value = last.value.slice(0, written.index);
    heading.data = {hProperties: {id: written?.[1] ?? anchor(textOf(heading))}};
  }
};

const heading = (Tag: "h2" | "h3") =>
  function Heading({id, children}: {id?: string; children?: ReactNode}) {
    return (
      <Tag id={id}>
        <a href={`#${id}`}>{children}</a>
      </Tag>
    );
  };

/** A page of the documentation, or the notes of a version. */
export function Markdown({text, version}: {text: string; version: string}) {
  const t = useTranslations("hero");
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, headingIds]}
        components={{
          h2: heading("h2"),
          h3: heading("h3"),
          a({href = "", children}) {
            const to = resolveLink(href, version);
            return to.startsWith("/") ? (
              <Link href={to}>{children}</Link>
            ) : (
              <a href={to}>{children}</a>
            );
          },
          table: ({children}) => (
            <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/8">
              <Table className="text-[15px]">{children}</Table>
            </div>
          ),
          thead: ({children, node}) =>
            // Some tables of the documentation have no titles.
            node && textOf(node as Node).trim() ? (
              <TableHeader className="bg-muted/60">{children}</TableHeader>
            ) : null,
          tbody: ({children}) => <TableBody>{children}</TableBody>,
          tr: ({children}) => <TableRow>{children}</TableRow>,
          th: ({children}) => (
            <TableHead className="px-4 text-muted-foreground">{children}</TableHead>
          ),
          td: ({children}) => (
            <TableCell className="min-w-32 px-4 py-3 align-top leading-relaxed whitespace-normal">
              {children}
            </TableCell>
          ),
          pre({node}) {
            const child = node?.children[0];
            if (child?.type !== "element") return null;
            const code = child.children.map(part => ("value" in part ? part.value : "")).join("");
            const [name = ""] = [child.properties.className].flat() as string[];
            return (
              <div className="relative rounded-2xl bg-card ring-1 ring-foreground/8">
                <ScrollArea>
                  <Code code={code} language={name.replace("language-", "")} />
                </ScrollArea>
                <CopyButton
                  text={code.trim()}
                  label={t("copy")}
                  done={t("copied")}
                  className="absolute top-2.5 right-2.5 bg-card"
                />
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
