import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { preconnect, preload } from "react-dom";
import { pointsAddress, TILES } from "@/components/map/addresses";
import { MAP } from "@/components/map/copy";
import { MapExplorer } from "@/components/map/explorer";
import { Filters } from "@/components/map/filters";
import { type MapQuery, oneOf, readQuery, searchOf, TRIALS } from "@/components/map/period";
import { ROWS } from "@/components/map/points";
import { TroubleArt } from "@/components/map/trouble-art";
import ui from "@/components/ui/ui.module.css";
import { isLang, todayInJapan } from "@/lib/dates";
import { alternates } from "@/lib/site";
import { areaNamed } from "../../_data/calendar-scope";
import { mapEventsFor, shortestPeriod } from "../../_data/map";

export async function generateMetadata({ params, searchParams }: PageProps<"/[lang]/map">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const { pageTitle: title, description } = MAP[lang];
  const filtered = Object.keys(await searchParams).length > 0;
  return {
    title,
    description,
    alternates: alternates(lang, "/map"),
    openGraph: { title, description, url: `/${lang}/map` },
    ...(filtered && { robots: { index: false, follow: true } }),
  };
}

export default async function Page({ params, searchParams }: PageProps<"/[lang]/map">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const values = await searchParams;
  const today = todayInJapan();
  const asked = readQuery(values);
  const area = asked.area ? areaNamed(asked.area) : undefined;
  if (area === null) notFound();
  const query: MapQuery = { ...asked, period: asked.period ?? shortestPeriod(asked, today) };
  const trial = process.env.NEXT_PUBLIC_PREVIEW === "1" ? oneOf(TRIALS, values.map) : undefined;
  preconnect(TILES, { crossOrigin: "anonymous" });
  preload(TILES, { as: "fetch", crossOrigin: "anonymous" });
  preload(pointsAddress(lang, searchOf(query)), { as: "fetch", crossOrigin: "anonymous" });
  return (
    <div className={ui.page}>
      <MapExplorer
        lang={lang}
        query={query}
        {...mapEventsFor(query, lang, today, ROWS)}
        trial={trial}
        art={<TroubleArt />}
      >
        <h1>{MAP[lang].title}</h1>
        <Filters lang={lang} query={query} area={area} />
      </MapExplorer>
    </div>
  );
}
