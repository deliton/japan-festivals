import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { isLang, LANGS } from "@/lib/dates";
import { SITE, SITE_URL } from "@/lib/site";
import "../globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { name, title, description } = SITE[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: `%s | ${name}` },
    description,
    openGraph: { siteName: name, type: "website", locale: lang === "ja" ? "ja_JP" : "en_US" },
  };
}

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const other = lang === "ja" ? "en" : "ja";
  return (
    <html lang={lang}>
      <body>
        <header>
          <a href={`/${lang}`}>{SITE[lang].name}</a>
          <a href={`/${other}`} hrefLang={other} lang={other}>
            {other === "ja" ? "日本語" : "English"}
          </a>
        </header>
        <main>{children}</main>
        <footer className="muted">
          <small>
            {lang === "ja"
              ? "「位置参照情報」（国土交通省）をもとにした Geolonia 住所データ（CC BY 4.0）と Wikidata（CC0）を加工して作成。祭りの情報の一部は神戸市ウェブサイト（神戸市）を加工して作成（CC BY 4.0）。"
              : "Positions are based on Geolonia address data (CC BY 4.0), made from the MLIT location reference data, and Wikidata (CC0), processed. Part of the festival data comes from the City of Kobe website (CC BY 4.0), processed."}
          </small>
        </footer>
      </body>
    </html>
  );
}
