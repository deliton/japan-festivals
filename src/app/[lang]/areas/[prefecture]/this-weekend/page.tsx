import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { coverageText, localName, notCoveredText } from "@/components/areas/copy";
import { isLang, type Lang } from "@/lib/dates";
import { findPrefecture } from "../../../../_data/areas";
import { isForSearch } from "../../../../_data/weekend";
import { type Place, weekendMetadata, WeekendView } from "../../../this-weekend/weekend-view";

export const dynamic = "force-dynamic";

function placeAt(slug: string, lang: Lang): Place | null {
  const prefecture = findPrefecture(slug);
  if (!prefecture) return null;
  const { code, path, events, cities } = prefecture;
  const name = localName(prefecture, lang);
  const covered = cities.filter((city) => city.events > 0);
  return {
    code,
    name,
    path,
    coverage: events > 0 ? coverageText(covered, "city", events, lang) : notCoveredText(name, lang),
    trail: [{ label: name, href: `/${lang}${path}` }],
    listed: isForSearch(prefecture),
  };
}

type Props = PageProps<"/[lang]/areas/[prefecture]/this-weekend">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, prefecture } = await params;
  const place = isLang(lang) ? placeAt(prefecture, lang) : null;
  return isLang(lang) && place ? weekendMetadata(place, lang) : {};
}

export default async function Page({ params }: Props) {
  const { lang, prefecture } = await params;
  const place = isLang(lang) ? placeAt(prefecture, lang) : null;
  if (!isLang(lang) || !place) notFound();
  return <WeekendView place={place} lang={lang} />;
}
