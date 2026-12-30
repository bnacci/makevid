import type {Viewport} from "next";
import localFont from "next/font/local";
import {NextIntlClientProvider} from "next-intl";
import {getTranslations} from "next-intl/server";
import {ThemeProvider} from "next-themes";
import type {ReactNode} from "react";
import {Footer} from "@/components/footer";
import {Header} from "@/components/header";
import {TooltipProvider} from "@/components/ui/tooltip";
import {routing} from "@/i18n/routing";
import {docPath, latest} from "@/lib/docs";
import {localeOf} from "@/lib/locale";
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
    {media: "(prefers-color-scheme: light)", color: "#f2f4f9"},
    {media: "(prefers-color-scheme: dark)", color: "#0f1322"},
  ],
};

export const generateStaticParams = () => routing.locales.map(lang => ({lang}));

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{lang: string}>;
}) {
  const lang = await localeOf(params);
  const t = await getTranslations("nav");
  return (
    <html
      lang={lang}
      className={`${text.variable} ${code.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <NextIntlClientProvider>
          <ThemeProvider attribute="class" disableTransitionOnChange>
            <TooltipProvider>
              <a
                className="fixed -top-20 left-4 z-50 rounded-full bg-primary px-5 py-2.5 text-primary-foreground focus:top-4"
                href="#content"
              >
                {t("skip")}
              </a>
              <Header docs={docPath(latest)} start={docPath(latest, "getting-started")} />
              <main id="content">{children}</main>
              <Footer />
            </TooltipProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
