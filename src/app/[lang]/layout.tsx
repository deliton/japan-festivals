import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/shell/footer";
import { Header } from "@/components/shell/header";
import { Visits } from "@/components/visits";
import { isLang, LANGS } from "@/lib/dates";
import { SITE, SITE_URL, X_ACCOUNT } from "@/lib/site";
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
  const { name, fullName, title, description } = SITE[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: title, template: lang === "ja" ? `%s｜${name}` : `%s | ${name}` },
    description,
    openGraph: { siteName: fullName, type: "website", locale: lang === "ja" ? "ja_JP" : "en_US" },
    twitter: { card: "summary_large_image", site: `@${X_ACCOUNT}` },
  };
}

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang: asked } = await params;
  const lang = isLang(asked) ? asked : "ja";
  return (
    <html lang={lang} className={`${heading.variable} ${poster.variable}`}>
      <body>
        <Header lang={lang} />
        <main id="main">{children}</main>
        <Footer lang={lang} />
        {process.env.VERCEL_ENV === "production" && <Visits />}
      </body>
    </html>
  );
}
