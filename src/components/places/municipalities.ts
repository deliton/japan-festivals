import type { Lang } from "@/lib/dates";
import type { Place } from "./store";

interface Area {
  name_ja: string;
  name_en: string;
  lat: number | null;
  lon: number | null;
}

interface Prefecture {
  name_ja: string;
  name_en: string;
  municipalities: (Area & { parent: string | null })[];
}

const fullName = (area: Area, prefecture: Prefecture, lang: Lang) =>
  lang === "ja" ? `${prefecture.name_ja}${area.name_ja}` : `${area.name_en}, ${prefecture.name_en}`;

export async function loadMunicipalities(lang: Lang): Promise<Place[]> {
  const answer = await fetch("/api/v1/areas");
  if (!answer.ok) throw new Error(`areas answered ${answer.status}`);
  const { prefectures } = (await answer.json()) as { prefectures: Prefecture[] };
  return prefectures.flatMap((prefecture) =>
    prefecture.municipalities.flatMap((area) =>
      area.lat === null || area.lon === null
        ? []
        : [{ name: fullName(area, prefecture, lang), lat: area.lat, lon: area.lon }],
    ),
  );
}

const squash = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[\s,]/g, "");

export function findMunicipality(all: readonly Place[], text: string): Place | null {
  const wanted = squash(text);
  if (!wanted) return null;
  const exact = all.find((place) => squash(place.name) === wanted);
  if (exact) return exact;
  const similar = all.filter((place) => squash(place.name).includes(wanted));
  return similar.length === 1 ? (similar[0] ?? null) : null;
}
