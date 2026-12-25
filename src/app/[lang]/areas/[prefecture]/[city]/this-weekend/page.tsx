import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { localName, notCoveredText, yearText } from "@/components/areas/copy";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { dataYear, eventsIn } from "../../../../../_data/area-events";
import { findArea } from "../../../../../_data/areas";
import { hasWeekendPage } from "../../../../../_data/weekend";
import { type Place, weekendMetadata, WeekendView } from "../../../../this-weekend/weekend-view";

export const dynamic = "force-dynamic";

function placeAt(slugs: { prefecture: string; city: string }, lang: Lang): Place | null {
  const found = findArea(slugs);
  if (!found) return null;
  const { prefecture, city } = found;
  const name = localName(city, lang);
  const year = dataYear(todayInJapan());
  const events = eventsIn(city.code).filter((event) => event.year === year);
  return {
    code: city.code,
    name,
    path: city.path,
    coverage: events.length > 0 ? yearText(events, year, lang) : notCoveredText(name, lang),
    trail: [
      { label: localName(prefecture, lang), href: `/${lang}${prefecture.path}` },
      { label: name, href: `/${lang}${city.path}` },
    ],
    listed: hasWeekendPage(city),
  };
}

type Props = PageProps<"/[lang]/areas/[prefecture]/[city]/this-weekend">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, ...slugs } = await params;
  const place = isLang(lang) ? placeAt(slugs, lang) : null;
  return isLang(lang) && place ? weekendMetadata(place, lang) : {};
}

export default async function Page({ params }: Props) {
  const { lang, ...slugs } = await params;
  const place = isLang(lang) ? placeAt(slugs, lang) : null;
  if (!isLang(lang) || !place) notFound();
  return <WeekendView place={place} lang={lang} />;
}
