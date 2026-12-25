import type { Lang } from "@/lib/dates";
import type { OriginPlace } from "../event/event-card";
import { nearParameter, type Origin } from "../places/store";
import { LIST } from "./copy";

export function originsOf(near: readonly string[], origins: readonly Origin[], lang: Lang): OriginPlace[] {
  return near.map((point, index) => {
    const known = origins.find((origin) => nearParameter([origin]) === point);
    return known ?? { slot: index, name: LIST[lang].place(index + 1) };
  });
}
