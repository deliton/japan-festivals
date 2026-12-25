"use client";

import type { Lang } from "@/lib/dates";
import { usePlaces } from "../places/store";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import type { ListAddress } from "./address";
import { LIST } from "./copy";
import { NearLink } from "./near-link";
import styles from "./places-bar.module.css";

export function PlacesPanel({ lang, address }: { lang: Lang; address: ListAddress }) {
  const words = LIST[lang];
  const names = usePlaces().flatMap((place) => (place ? [place.name] : []));
  const isSaved = names.length > 0;
  return (
    <div className={styles.panel}>
      <p>{isSaved ? words.savedPlaces(names.join(lang === "ja" ? "、" : ", ")) : words.noPlaces}</p>
      <NearLink lang={lang} address={address} patch={{ sort: "best" }} className={ui.primary}>
        <Icon name="place" size={20} />
        {isSaved ? words.preferPlaces : words.addPlaces}
      </NearLink>
    </div>
  );
}
