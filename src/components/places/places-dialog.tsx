"use client";

import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { PLACES } from "./copy";
import { PlaceField } from "./place-field";
import styles from "./places.module.css";
import { usePlaces } from "./store";
import { useMunicipalities } from "./use-municipalities";

const SUGGESTIONS = "municipalities";

export function PlacesDialog({ lang }: { lang: Lang }) {
  const places = usePlaces();
  const { all, state, load } = useMunicipalities(lang);
  const words = PLACES[lang];
  return (
    <div
      id="places"
      popover="auto"
      role="dialog"
      aria-labelledby="places-title"
      className={styles.dialog}
      onToggle={(event) => {
        if (event.newState === "open") load();
      }}
    >
      <div className={styles.head}>
        <h2 id="places-title">{words.title}</h2>
        <button
          type="button"
          popoverTarget="places"
          popoverTargetAction="hide"
          className={ui.round}
          aria-label={words.close}
        >
          <Icon name="close" />
        </button>
      </div>
      {places.map((place, slot) => (
        <PlaceField
          key={words.slots[slot]}
          lang={lang}
          slot={slot}
          place={place}
          all={all}
          suggestions={SUGGESTIONS}
          withLocation={slot === 0}
        />
      ))}
      <datalist id={SUGGESTIONS}>
        {all.map((place) => (
          <option key={`${place.name}${place.lat}`} value={place.name} />
        ))}
      </datalist>
      {state === "failed" && (
        <p role="alert" className={styles.trouble}>
          {words.failed}
        </p>
      )}
      <p className={ui.muted}>{words.saved}</p>
    </div>
  );
}
