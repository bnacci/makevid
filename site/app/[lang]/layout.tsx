import type {Viewport} from "next";
import localFont from "next/font/local";
import {NextIntlClientProvider} from "next-intl";
import {getTranslations} from "next-intl/server";
import {ThemeProvider} from "next-themes";
import type {ReactNode} from "react";
import {Footer, Header} from "@/components/chrome";
import {routing} from "@/i18n/routing";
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
    {media: "(prefers-color-scheme: light)", color: "#ffffff"},
    {media: "(prefers-color-scheme: dark)", color: "#0a0d18"},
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
            <a className="skip" href="#content">
              {t("skip")}
            </a>
            <Header />
            <main id="content">{children}</main>
            <Footer />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
