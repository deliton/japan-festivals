import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { isLang, LANGS } from "@/lib/dates";
import { SITE, SITE_URL } from "@/lib/site";
import { heading, poster } from "../fonts";
import "../globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161d30" },
  ],
};

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { name, title, description } = SITE[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: lang === "ja" ? `%s｜${name}` : `%s | ${name}` },
    description,
    openGraph: { siteName: name, type: "website", locale: lang === "ja" ? "ja_JP" : "en_US" },
    robots: process.env.YOIBI_NOINDEX ? { index: false, follow: false } : undefined,
  };
}

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang} className={`${heading.variable} ${poster.variable}`}>
      <body>
        <Header lang={lang} />
        <main id="main">{children}</main>
        <Footer lang={lang} />
      </body>
    </html>
  );
}
