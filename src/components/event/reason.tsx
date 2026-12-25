"use client";

import type { Lang } from "@/lib/dates";
import styles from "./event-card.module.css";
import { useToday } from "./today";
import { type Counted, soonText } from "./when";

const SEPARATOR: Record<Lang, string> = { ja: "・", en: " · " };

interface Props {
  event: Counted;
  famous: string | null;
  lang: Lang;
}

export function Reason({ event, famous, lang }: Props) {
  const today = useToday();
  const soon = today && soonText(event, lang, today);
  return <div className={styles.reason}>{[famous, soon].filter(Boolean).join(SEPARATOR[lang])}</div>;
}
