import { coverageText, localName, notCoveredText, yearText } from "@/components/areas/copy";
import { SOON_PAGE } from "@/components/soon/copy";
import type { Crumb } from "@/components/ui/breadcrumb";
import { type Lang, todayInJapan } from "@/lib/dates";
import type { SharePicture } from "@/lib/site";
import { dataYear, eventsIn } from "../../_data/area-events";
import { coveredPrefectures, findArea, findPrefecture } from "../../_data/areas";
import { areaShare } from "../../_data/share";

export interface Place {
  code: string | null;
  name: string;
  path: string;
  coverage: string;
  trail: Crumb[];
  picture?: SharePicture;
}

export interface Slugs {
  prefecture?: string;
  city?: string;
}

function japan(lang: Lang): Place {
  const covered = coveredPrefectures();
  const events = covered.reduce((sum, area) => sum + area.events, 0);
  return {
    code: null,
    name: SOON_PAGE[lang].japan,
    path: "",
    coverage: coverageText(covered, "prefecture", events, lang),
    trail: [],
  };
}

function prefectureAt(slug: string, lang: Lang): Place | null {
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
    picture: areaShare(prefecture, lang),
  };
}

function cityAt(slugs: { prefecture: string; city: string }, lang: Lang): Place | null {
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
    picture: areaShare(prefecture, lang),
  };
}

export function placeAt({ prefecture, city }: Slugs, lang: Lang): Place | null {
  if (prefecture === undefined) return japan(lang);
  return city === undefined ? prefectureAt(prefecture, lang) : cityAt({ prefecture, city }, lang);
}
