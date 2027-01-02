"use client";

import { useEffect, useState } from "react";
import { type Lang, todayInJapan } from "@/lib/dates";
import { byListDay } from "@/lib/ranking";
import { useTodaySince } from "../event/today";
import type { CardEvent } from "../event/types";
import { isInJapan, nearParameter, type Origin, useOrigins, useVisit } from "../places/store";
import { HOME } from "./copy";
import { DateRow } from "./date-row";
import styles from "./upcoming.module.css";

const ROWS = 7;

type Answer = { near: string; events: CardEvent[] | null };

async function loadNear(near: string): Promise<CardEvent[]> {
  const answer = await fetch(
    `/api/v1/events?near=${near}&radius_km=100&undated=0&state=confirmed,expected,uncertain&limit=${ROWS}`,
  );
  if (!answer.ok) throw new Error(`events answered ${answer.status}`);
  const { items } = (await answer.json()) as { items: CardEvent[] };
  return items.toSorted(byListDay(todayInJapan()));
}

const NO_ORIGINS: readonly Origin[] = [];
const NOWHERE: Answer = { near: "", events: [] };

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

function captionOf(answer: Answer | null, origins: readonly Origin[], lang: Lang): string {
  const words = HOME[lang];
  if (!answer) return words.nationwide;
  if (!answer.events) return words.failed;
  if (answer.events.length === 0) return words.noneNearby;
  return words.nearby(origins.map((origin) => origin.name).join(lang === "ja" ? "、" : ", "));
}

interface Props {
  lang: Lang;
  built: string;
  events: readonly CardEvent[];
}

export const notOver = (events: readonly CardEvent[], today: string): CardEvent[] =>
  events.filter(({ end_date }) => !end_date || end_date >= today);

export function Upcoming({ lang, built, events }: Props) {
  const today = useTodaySince(built);
  const places = useOrigins();
  const near = nearParameter(places);
  const loaded = useNearby(near);
  const visit = useVisit();
  const isAbroad = visit ? !isInJapan(visit) : places.length > 0 && !near;
  const answer = isAbroad ? NOWHERE : loaded;
  const origins = places.filter(isInJapan);
  const nearby = answer?.events?.length ? answer.events : null;
  return (
    <>
      <p className={styles.caption} aria-live="polite">
        {captionOf(answer, origins, lang)}
      </p>
      <ol className={styles.rows} aria-busy={Boolean(near) && !answer}>
        {notOver(nearby ?? events, today).map((event) => (
          <DateRow
            key={event.occurrence_id}
            event={event}
            lang={lang}
            today={today}
            origins={nearby ? origins : NO_ORIGINS}
          />
        ))}
      </ol>
    </>
  );
}
