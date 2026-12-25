"use client";

import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import sheet from "../ui/sheet.module.css";
import ui from "../ui/ui.module.css";
import { PLACES } from "./copy";
import { PlaceField } from "./place-field";
import styles from "./places.module.css";
import { type Place, usePlaces, useVisit, visitFrom } from "./store";
import { useMunicipalities } from "./use-municipalities";

const SUGGESTIONS = "municipalities";

function Head({ lang }: { lang: Lang }) {
  const words = PLACES[lang];
  return (
    <div className={sheet.head}>
      <h2 id="places-title" tabIndex={-1}>
        {words.title}
      </h2>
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
  );
}

function Suggestions({ all }: { all: readonly Place[] }) {
  return (
    <datalist id={SUGGESTIONS}>
      {all.map((place) => (
        <option key={`${place.name}${place.lat}`} value={place.name} />
      ))}
    </datalist>
  );
}

function stop() {
  document.getElementById("places-title")?.focus();
  visitFrom(null);
}

function Visit({ lang }: { lang: Lang }) {
  const words = PLACES[lang];
  if (!useVisit()) return null;
  return (
    <p className={styles.visit}>
      {words.visiting}
      <button type="button" className={styles.clear} onClick={stop}>
        {words.stop}
      </button>
    </p>
  );
}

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
      className={`${sheet.sheet} ${styles.dialog}`}
      onToggle={(event) => {
        if (event.newState === "open") load();
      }}
    >
      <Head lang={lang} />
      <Visit lang={lang} />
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
      <Suggestions all={all} />
      {state === "failed" && (
        <p role="alert" className={styles.trouble}>
          {words.failed}
        </p>
      )}
      <p className={ui.muted}>{words.saved}</p>
    </div>
  );
}
