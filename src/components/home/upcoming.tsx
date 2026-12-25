"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/dates";
import type { OriginPlace } from "../event/event-card";
import { EventGrid } from "../event/event-grid";
import type { CardEvent } from "../event/types";
import { nearParameter, type Places, usePlaces } from "../places/store";
import ui from "../ui/ui.module.css";
import { HOME } from "./copy";
import styles from "./upcoming.module.css";

type Answer = { near: string; events: CardEvent[] | null };

async function loadNear(near: string): Promise<CardEvent[]> {
  const answer = await fetch(`/api/v1/events?near=${near}&radius_km=100&undated=0&limit=12`);
  if (!answer.ok) throw new Error(`events answered ${answer.status}`);
  return ((await answer.json()) as { items: CardEvent[] }).items;
}

function useNearby(near: string): Answer | null {
  const [answer, setAnswer] = useState<Answer | null>(null);
  useEffect(() => {
    if (!near) return undefined;
    let current = true;
    loadNear(near).then(
      (events) => current && setAnswer({ near, events }),
      () => current && setAnswer({ near, events: null }),
    );
    return () => {
      current = false;
    };
  }, [near]);
  return answer?.near === near ? answer : null;
}

function originsOf(places: Places): OriginPlace[] {
  return places.flatMap((place, slot) => (place ? [{ slot, name: place.name }] : []));
}

function fill(events: readonly CardEvent[]): CardEvent[] {
  let cells = 0;
  return events.filter((event) => {
    const size = event.is_platinum ? 2 : 1;
    const fits = cells + size <= 8;
    if (fits) cells += size;
    return fits;
  });
}

function captionOf(answer: Answer | null, origins: readonly OriginPlace[], lang: Lang): string {
  const words = HOME[lang];
  if (!answer) return words.nationwide;
  if (!answer.events) return words.failed;
  if (answer.events.length === 0) return words.noneNearby;
  return words.nearby(origins.map((origin) => origin.name).join(lang === "ja" ? "、" : ", "));
}

export function Upcoming({ lang, today, events }: { lang: Lang; today: string; events: readonly CardEvent[] }) {
  const places = usePlaces();
  const near = nearParameter(places);
  const answer = useNearby(near);
  const origins = originsOf(places);
  const nearby = near && answer?.events?.length ? fill(answer.events) : null;
  return (
    <>
      <p className={`${ui.muted} ${styles.caption}`} aria-live="polite">
        {captionOf(near ? answer : null, origins, lang)}
      </p>
      <div className={styles.cards} aria-busy={Boolean(near) && !answer}>
        <EventGrid events={nearby ?? events} lang={lang} today={today} origins={nearby ? origins : []} withReason />
      </div>
    </>
  );
}
