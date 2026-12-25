"use client";

import { type FormEvent, useId, useState } from "react";
import type { Lang } from "@/lib/dates";
import { Icon, type IconName } from "../ui/icon";
import { PLACES } from "./copy";
import { locate } from "./locate";
import { findMunicipality } from "./municipalities";
import styles from "./places.module.css";
import { type Place, savePlace } from "./store";

const ICONS: readonly IconName[] = ["home", "place2", "place3"];

type Trouble = "unclear" | "uncovered" | "denied" | null;

function LocateButton({ lang, slot, onTrouble }: { lang: Lang; slot: number; onTrouble: (trouble: Trouble) => void }) {
  const [busy, setBusy] = useState(false);
  const words = PLACES[lang];
  const start = async () => {
    setBusy(true);
    try {
      savePlace(slot, { name: words.here, ...(await locate()) });
      onTrouble(null);
    } catch {
      onTrouble("denied");
    }
    setBusy(false);
  };
  return (
    <button type="button" className={styles.locate} onClick={() => void start()} disabled={busy}>
      <Icon name="locate" size={20} />
      {busy ? words.locating : words.locate}
    </button>
  );
}

interface NameLabelProps {
  label: string;
  place: Place | null;
  hint: string;
  suggestions: string;
  message: string;
  trouble: Trouble;
}

function NameLabel({ label, place, hint, suggestions, message, trouble }: NameLabelProps) {
  return (
    <label>
      {label}
      <input
        key={place?.name}
        name="place"
        defaultValue={place?.name}
        placeholder={hint}
        list={suggestions}
        autoComplete="off"
        aria-describedby={trouble ? message : undefined}
        aria-invalid={(trouble !== null && trouble !== "denied") || undefined}
        onBlur={(event) => event.currentTarget.form?.requestSubmit()}
      />
    </label>
  );
}

function chosenBy(text: string, place: Place | null, all: readonly Place[]) {
  if (!text) return null;
  return text === place?.name ? place : findMunicipality(all, text);
}

interface Props {
  lang: Lang;
  slot: number;
  place: Place | null;
  all: readonly Place[];
  suggestions: string;
  withLocation: boolean;
}

export function PlaceField({ lang, slot, place, all, suggestions, withLocation }: Props) {
  const [trouble, setTrouble] = useState<Trouble>(null);
  const message = useId();
  const words = PLACES[lang];
  const choose = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("place") as HTMLInputElement;
    const text = input.value.trim();
    const found = chosenBy(text, place, all);
    setTrouble(typeof found === "string" ? found : null);
    if (typeof found !== "string" && (found || place)) savePlace(slot, found);
  };
  return (
    <form className={styles.field} onSubmit={choose}>
      <div className={styles.line}>
        <Icon name={ICONS[slot] ?? "place"} />
        <NameLabel
          label={words.slots[slot] ?? ""}
          place={place}
          hint={words.hint}
          suggestions={suggestions}
          message={message}
          trouble={trouble}
        />
        {place && (
          <button type="button" className={styles.clear} onClick={() => savePlace(slot, null)}>
            {words.clear}
          </button>
        )}
      </div>
      {withLocation && <LocateButton lang={lang} slot={slot} onTrouble={setTrouble} />}
      {trouble && (
        <p id={message} role="alert" className={styles.trouble}>
          {words[trouble]}
        </p>
      )}
    </form>
  );
}
