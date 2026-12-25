import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Closing } from "@/components/app-page/closing";
import { APP } from "@/components/app-page/copy";
import { Facts } from "@/components/app-page/facts";
import { APP_HERO, AppHero } from "@/components/app-page/hero";
import { Stop } from "@/components/app-page/stop";
import { PhotoCredits } from "@/components/landing/credits";
import landing from "@/components/landing/landing.module.css";
import type { Pair } from "@/components/landing/day-night";
import { isLang, todayInJapan } from "@/lib/dates";
import { alternates, pageGraph } from "@/lib/site";

export const revalidate = 3600;

const NEAR: Pair = { day: "hirano", night: "kishiwada" };
const MAP: Pair = { day: "otori", night: "yodogawa" };
const SURE: Pair = { day: "mozu", night: "mozu" };

export async function generateMetadata({ params }: PageProps<"/[lang]/app">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { title, description } = APP[lang];
  return {
    title,
    description,
    alternates: alternates(lang, "/app"),
    openGraph: pageGraph(lang, { title, description }, `/${lang}/app`),
  };
}

export default async function Page({ params }: PageProps<"/[lang]/app">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const today = todayInJapan();
  const words = APP[lang];
  const both = { lang, today };
  return (
    <div className={landing.landing}>
      <AppHero {...both} />
      <Stop words={words.near} photos={NEAR} screen="list" {...both} />
      <Stop words={words.map} photos={MAP} screen="map" {...both} />
      <Stop words={words.sure} photos={SURE} screen="event" {...both} />
      <Facts lang={lang} />
      <Closing lang={lang} />
      <PhotoCredits
        shots={[APP_HERO, NEAR, MAP, SURE].flatMap(({ day, night }) => [day, night])}
        screens={["calendar", "list", "map", "event"]}
        {...both}
      />
    </div>
  );
}
