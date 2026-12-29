import type { ShotName } from "@/components/landing/shots";
import { lanterns, pictureOf } from "@/components/share/picture";
import type { Pictured } from "@/components/share/card";
import { type Lang, todayInJapan } from "@/lib/dates";
import { database, first } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import type { SharePicture } from "@/lib/site";
import { eventName } from "@/lib/text";
import type { EventDetail } from "@/lib/types";
import type { Area } from "./area-tree";
import { shown } from "./landing";

export const areaTitle = ({
  name_ja,
  name_en,
}: Pick<Area, "name_ja" | "name_en">): Record<Lang, readonly string[]> => ({
  ja: [`${name_ja}の`, "祭り・花火"],
  en: ["Matsuri and fireworks", `in ${name_en}`],
});

export const areaShare = (area: Pick<Area, "path" | "name_ja" | "name_en">, lang: Lang): SharePicture => ({
  url: `/${lang}${area.path}/opengraph-image`,
  alt: areaTitle(area)[lang].join(lang === "ja" ? "" : " "),
});

const BEST = `
  SELECT event.id FROM event JOIN place ON place.id = place_id
  JOIN json_each(?) AS area ON area.value = substr(municipality_code, 1, 2)
  LEFT JOIN image ON image.id = (SELECT image_id FROM event_image WHERE event_id = event.id ORDER BY id LIMIT 1)
  ORDER BY image.kind = 'event' AND image.url LIKE '/photos/%' AND width >= 1000 DESC, tier DESC,
    CASE scale WHEN 'national' THEN 0 WHEN 'regional' THEN 1 ELSE 2 END, area.key, event.id
  LIMIT 1`;

async function namedPicture(subject: Pick<EventDetail, "event" | "images">, lang: Lang): Promise<Pictured> {
  const picture = await pictureOf(subject, lang);
  return picture.credit ? { ...picture, label: eventName(subject.event, lang) } : picture;
}

export async function shotPicture(name: ShotName, lang: Lang): Promise<Pictured> {
  const [shot] = shown([name], todayInJapan());
  return shot ? namedPicture({ event: shot.event, images: [shot.image] }, lang) : lanterns(lang);
}

export async function areaPicture(prefectures: readonly string[], lang: Lang): Promise<Pictured> {
  const best = first<{ id: number }>(database(), BEST, [JSON.stringify(prefectures)]);
  const detail = best && eventDetail(database(), best.id, todayInJapan());
  return detail ? namedPicture(detail, lang) : lanterns(lang);
}
