"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef } from "react";
import type { Lang } from "@/lib/dates";
import type { Places } from "../places/store";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { MAP } from "./copy";
import { isPlaced, type MapEvent, type MapPoint } from "./points";
import styles from "./results.module.css";
import { Summary } from "./summary";
import { nearestPlace } from "./view";

export interface Listing {
  title: string;
  events: readonly MapEvent[];
  total: number;
  more: string | null;
}

interface RowProps {
  event: MapEvent;
  lang: Lang;
  places: Places;
  chosen: boolean;
  ready: boolean;
  onShow: (point: MapPoint) => void;
}

function Row({ event, lang, places, chosen, ready, onShow }: RowProps) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const list = row.current?.parentElement;
    if (!chosen || !row.current || !list) return;
    const { top, bottom } = row.current.getBoundingClientRect();
    const frame = list.getBoundingClientRect();
    if (top < frame.top || bottom > frame.bottom) list.scrollTop += top - frame.top - 4;
  }, [chosen]);
  return (
    <li ref={row} className={chosen ? styles.chosen : styles.row}>
      <Summary event={event} lang={lang} nearest={nearestPlace(event, places)} />
      {isPlaced(event) && (
        <button
          type="button"
          className={styles.show}
          disabled={!ready}
          aria-pressed={chosen}
          aria-label={MAP[lang].onMap(event.name)}
          onClick={() => onShow(event)}
        >
          <Icon name="place" />
        </button>
      )}
    </li>
  );
}

interface Props extends Pick<RowProps, "lang" | "places" | "ready" | "onShow"> {
  listing: Listing;
  chosen: readonly MapPoint[];
  empty: ReactNode;
  unmapped: number;
  listHref: string;
}

export function Results({ listing, lang, places, ready, chosen, onShow, empty, unmapped, listHref }: Props) {
  const words = MAP[lang];
  const { title, events, total, more } = listing;
  return (
    <section id="results" tabIndex={-1} aria-labelledby="results-title" className={styles.results}>
      <div className={styles.head} aria-live="polite">
        <h2 id="results-title">{title}</h2>
        <span className={ui.muted}>{words.count(total)}</span>
      </div>
      {total === 0 ? (
        <div className={styles.empty}>{empty}</div>
      ) : (
        <ul className={styles.rows}>
          {events.map((event) => (
            <Row
              key={event.id}
              event={event}
              lang={lang}
              places={places}
              ready={ready}
              chosen={chosen.some(({ id }) => id === event.id)}
              onShow={onShow}
            />
          ))}
          {more && (
            <li className={styles.more}>
              <Link href={listHref}>{more}</Link>
            </li>
          )}
          {unmapped > 0 && <li className={ui.muted}>{words.unmapped(unmapped)}</li>}
        </ul>
      )}
    </section>
  );
}
