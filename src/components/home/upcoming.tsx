"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/dates";
import { fillCells } from "../event/fill";
import { EventGrid } from "../event/event-grid";
import type { CardEvent } from "../event/types";
import { isInJapan, nearParameter, type Origin, useOrigins, useVisit } from "../places/store";
import ui from "../ui/ui.module.css";
import { HOME } from "./copy";
import styles from "./upcoming.module.css";

type Answer = { near: string; events: CardEvent[] | null };

async function loadNear(near: string): Promise<CardEvent[]> {
  const answer = await fetch(
    `/api/v1/events?near=${near}&radius_km=100&undated=0&state=confirmed,expected,uncertain&limit=12`,
  );
  if (!answer.ok) throw new Error(`events answered ${answer.status}`);
  return ((await answer.json()) as { items: CardEvent[] }).items;
}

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

export function Upcoming({ lang, today, events }: { lang: Lang; today: string; events: readonly CardEvent[] }) {
  const places = useOrigins();
  const near = nearParameter(places);
  const loaded = useNearby(near);
  const visit = useVisit();
  const isAbroad = visit ? !isInJapan(visit) : places.length > 0 && !near;
  const answer = isAbroad ? NOWHERE : loaded;
  const origins = places.filter(isInJapan);
  const nearby = answer?.events?.length ? fillCells(answer.events) : null;
  return (
    <>
      <p className={`${ui.muted} ${styles.caption}`} aria-live="polite">
        {captionOf(answer, origins, lang)}
      </p>
      <div className={styles.cards} aria-busy={Boolean(near) && !answer}>
        <EventGrid events={nearby ?? events} lang={lang} today={today} origins={nearby ? origins : []} withReason />
      </div>
    </>
  );
}
