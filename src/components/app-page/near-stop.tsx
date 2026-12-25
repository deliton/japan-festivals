import type { Lang } from "@/lib/dates";
import { EventCard } from "../event/event-card";
import type { CardEvent } from "../event/types";
import { Icon, type IconName } from "../ui/icon";
import styles from "./app-page.module.css";
import { APP } from "./copy";
import { Frame } from "./frame";
import { EXAMPLE_PLACES } from "./screens";
import { Stop } from "./stop";

const ICONS: readonly IconName[] = ["home", "place2", "place3"];

export function NearStop({ lang, today, events }: { lang: Lang; today: string; events: readonly CardEvent[] }) {
  const words = APP[lang].near;
  const origins = EXAMPLE_PLACES.map((place) => ({ slot: place.slot, name: place[lang] }));
  const visual = (
    <Frame title={APP[lang].screens.list} lang={lang}>
      <ul className={styles.cards}>
        {events.map((event) => (
          <li key={event.occurrence_id}>
            <EventCard event={event} lang={lang} today={today} origins={origins} />
          </li>
        ))}
      </ul>
    </Frame>
  );
  return (
    <Stop words={words} visual={visual}>
      <h3>{words.places}</h3>
      <ul className={styles.places}>
        {origins.map(({ slot, name }) => (
          <li key={name}>
            <Icon name={ICONS[slot] ?? "place"} />
            <span>
              <small>{words.slots[slot]}</small>
              {name}
            </span>
          </li>
        ))}
      </ul>
    </Stop>
  );
}
