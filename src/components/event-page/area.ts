import type { Lang } from "@/lib/dates";
import type { EventSummary } from "@/lib/types";
import type { Crumb } from "../ui/breadcrumb";

type Placed = Pick<EventSummary, "prefecture_ja" | "prefecture_en" | "city_ja" | "city_en">;

const slug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/-ku$/, "")
    .replace(/[^a-z0-9]+/g, "-");

function cityCrumbs({ city_ja, city_en }: Placed, lang: Lang): { label: string; part: string }[] {
  const [ward, city] = city_en.split(", ");
  const names = /^(.+市)(.+区)$/.exec(city_ja);
  if (!ward || !city || !names) return [{ label: lang === "ja" ? city_ja : city_en, part: slug(city_en) }];
  return [
    { label: lang === "ja" ? (names[1] ?? city_ja) : city, part: slug(city) },
    { label: lang === "ja" ? (names[2] ?? city_ja) : ward, part: slug(ward) },
  ];
}

export function areaCrumbs(event: Placed, lang: Lang): (Crumb & { href: string })[] {
  const prefecture = {
    label: lang === "ja" ? event.prefecture_ja : event.prefecture_en,
    part: slug(event.prefecture_en),
  };
  let path = `/${lang}/areas`;
  return [prefecture, ...cityCrumbs(event, lang)].map(({ label, part }) => {
    path = `${path}/${part}`;
    return { label, href: path };
  });
}
