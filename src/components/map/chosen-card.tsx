"use client";

import type { Lang } from "@/lib/dates";
import type { Places } from "../places/store";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import styles from "./chosen-card.module.css";
import { MAP } from "./copy";
import type { MapPoint } from "./points";
import { Summary } from "./summary";
import { nearestPlace } from "./view";

interface Props {
  events: readonly MapPoint[];
  lang: Lang;
  places: Places;
  onClose: () => void;
}

export function ChosenCard({ events, lang, places, onClose }: Props) {
  const words = MAP[lang];
  if (events.length === 0) return null;
  return (
    <section className={styles.card} aria-label={words.chosen}>
      <div className={styles.events}>
        {events.length > 1 && <h2>{words.together(events.length)}</h2>}
        {events.map((event) => (
          <Summary key={event.id} event={event} lang={lang} nearest={nearestPlace(event, places)} withPlace />
        ))}
      </div>
      <button type="button" className={ui.round} aria-label={words.close} onClick={onClose}>
        <Icon name="close" />
      </button>
    </section>
  );
}
