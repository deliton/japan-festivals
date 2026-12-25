import { type Lang, MONTHS_EN } from "@/lib/dates";
import type { EventSummary } from "@/lib/types";
import styles from "./big-date.module.css";

export type Dated = Pick<EventSummary, "start_date" | "month" | "state">;

export interface DateParts {
  before: string;
  day: string;
  after: string;
}

const shortMonth = (month: number) => (MONTHS_EN[month - 1] ?? "").slice(0, 3);

export function dateParts({ start_date: start, month, state }: Dated, lang: Lang): DateParts {
  if (!start) {
    if (!month) return { before: "", day: "?", after: "" };
    return lang === "ja"
      ? { before: "", day: `${month}`, after: "月" }
      : { before: "", day: shortMonth(month), after: "" };
  }
  const [starts = 0, day = 0] = start.slice(5).split("-").map(Number);
  const unsure = state === "uncertain";
  return lang === "ja"
    ? { before: "", day: `${starts}.${day}`, after: unsure ? "ごろ" : "" }
    : { before: unsure ? "around" : "", day: `${shortMonth(starts)} ${day}`, after: "" };
}

export function BigDate({ parts: { before, day, after } }: { parts: DateParts }) {
  return (
    <span className={styles.date} aria-hidden="true">
      {before && <small className={styles.before}>{before} </small>}
      {day}
      {after && <small>{after}</small>}
    </span>
  );
}
