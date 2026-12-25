import { daysBetween, type Lang } from "@/lib/dates";
import { eventPath } from "@/lib/site";
import { eventName } from "@/lib/text";
import type { State } from "@/lib/types";
import type { Shown } from "@/app/_data/landing";
import { shortWhen, soonText } from "../event/when";
import { type DateParts, dateParts } from "../landing/big-date";
import type { Pictured } from "../landing/photo";
import { type ShotName, SHOTS } from "../landing/shots";
import { HOME } from "./copy";

const SOON = 14;

export interface Slide {
  key: ShotName;
  href: string;
  title: string;
  city: string;
  when: string;
  kick: string;
  parts: DateParts;
  short: DateParts;
  state: State;
  at: { lat: number; lon: number } | null;
  image: Pictured;
  focus: { wide: string; tall: string };
  credit: string;
}

export function slideOf({ name, image, event }: Shown, lang: Lang, today: string): Slide {
  const words = HOME[lang];
  const kind = event.type === "fireworks" ? words.fireworks : words.matsuri;
  const soon = soonText(event, lang, today);
  const { url, width, height, author, licence } = image;
  return {
    key: name,
    href: eventPath(event, lang),
    title: eventName(event, lang),
    city: lang === "ja" ? event.city_ja : event.city_en,
    when: shortWhen(event, lang, today),
    kick: soon ? `${kind} · ${soon}` : kind,
    parts: dateParts(event, lang),
    short: dateParts({ ...event, state: "expected" }, lang),
    state: event.state,
    at: event.lat === null || event.lon === null ? null : { lat: event.lat, lon: event.lon },
    image: { url, width, height },
    focus: SHOTS[name],
    credit: `${words.photo}${author} · ${licence}`,
  };
}

export function opening(shown: readonly Shown[], wanted: ShotName | undefined, today: string): number {
  const first = shown[0]?.event.start_date;
  if (first && daysBetween(today, first) <= SOON) return 0;
  return Math.max(
    shown.findIndex(({ name }) => name === wanted),
    0,
  );
}
