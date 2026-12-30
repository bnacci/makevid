import type {Viewport} from "next";
import localFont from "next/font/local";
import {notFound} from "next/navigation";
import {ThemeProvider} from "next-themes";
import type {ReactNode} from "react";
import {Footer, Header} from "@/components/chrome";
import {words} from "@/lib/words";
import {isLang, languages} from "@/lib/site";
import "../globals.css";

const text = localFont({
  src: "../../node_modules/@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2",
  variable: "--font-text",
  weight: "300 900",
});
const code = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-code",
  weight: "100 800",
  adjustFontFallback: false,
});

export const viewport: Viewport = {
  themeColor: [
    {media: "(prefers-color-scheme: light)", color: "#ffffff"},
    {media: "(prefers-color-scheme: dark)", color: "#0a0d18"},
  ],
};

export const generateStaticParams = () => languages.map(lang => ({lang}));

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{lang: string}>;
}) {
  const {lang} = await params;
  if (!isLang(lang)) notFound();
  return (
    <html
      lang={lang}
      className={`${text.variable} ${code.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider attribute="class" disableTransitionOnChange>
          <a className="skip" href="#content">
            {words[lang].nav.skip}
          </a>
          <Header lang={lang} words={words[lang]} />
          <main id="content">{children}</main>
          <Footer lang={lang} words={words[lang]} />
        </ThemeProvider>
      </body>
    </html>
  );
}
