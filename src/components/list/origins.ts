import type { Lang } from "@/lib/dates";
import type { OriginPlace } from "../event/event-card";
import { nearParameter, type Places } from "../places/store";
import { LIST } from "./copy";

export function originsOf(near: readonly string[], places: Places, lang: Lang): OriginPlace[] {
  const saved = places.map((place) => nearParameter([place]));
  return near.map((point, index) => {
    const slot = saved.indexOf(point);
    const name = places[slot]?.name;
    return name ? { slot, name } : { slot: index, name: LIST[lang].place(index + 1) };
  });
}
