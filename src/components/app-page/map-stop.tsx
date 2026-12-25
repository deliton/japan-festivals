import type { Lang } from "@/lib/dates";
import { EventCard } from "../event/event-card";
import type { CardEvent } from "../event/types";
import styles from "./app-page.module.css";
import { APP } from "./copy";
import { Frame } from "./frame";
import type { Venue } from "./lights";
import { LightsMap } from "./lights-map";
import { Stop } from "./stop";

interface Props {
  lang: Lang;
  today: string;
  venues: readonly Venue[];
  picked: CardEvent | null;
}

export function MapStop({ lang, today, venues, picked }: Props) {
  const words = APP[lang].map;
  const visual = (
    <Frame title={APP[lang].screens.map} lang={lang}>
      <div className={styles.night} data-night="">
        <LightsMap venues={venues} picked={picked} lang={lang} />
      </div>
      {picked && (
        <>
          <p className={styles.pickedTitle}>{words.picked}</p>
          <div>
            <EventCard event={picked} lang={lang} today={today} />
          </div>
        </>
      )}
    </Frame>
  );
  return (
    <Stop words={words} visual={visual}>
      <p>{words.lights}</p>
    </Stop>
  );
}
