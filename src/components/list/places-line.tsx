"use client";

import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { nearParameter, useKnown, useOrigins } from "../places/store";
import { Icon } from "../ui/icon";
import { changed, hrefOf, type ListAddress } from "./address";
import { LIST } from "./copy";
import { originsOf } from "./origins";
import styles from "./places-bar.module.css";

export function PlacesLine({ lang, address }: { lang: Lang; address: ListAddress }) {
  const words = LIST[lang];
  const places = useOrigins();
  const saved = nearParameter(places).split(";").filter(Boolean);
  const isOther = saved.length > 0 && address.near.some((point) => !saved.includes(point));
  const names = originsOf(address.near, useKnown(), lang).map((origin) => origin.name);
  return (
    <div className={styles.line}>
      <Icon name="place" size={18} />
      <span>{names.join(lang === "ja" ? "、" : ", ")}</span>
      {isOther ? (
        <Link href={hrefOf(lang, changed(address, { near: saved }))} scroll={false} prefetch={false}>
          {words.updatePlaces}
        </Link>
      ) : (
        <button type="button" popoverTarget="places">
          {words.changePlaces}
        </button>
      )}
    </div>
  );
}
