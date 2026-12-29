import { addDays } from "@/lib/dates";
import { holidays } from "../calendar/holidays";

export interface Days {
  from: string;
  to: string;
}

export type Period = "week" | "weekend";

export const PERIODS: readonly Period[] = ["week", "weekend"];

const WEEK = 7;

const isHoliday = (day: string): boolean => holidays(Number(day.slice(0, 4))).has(day);

function daysOffAround(saturday: string): Days {
  let from = saturday;
  let to = addDays(saturday, 1);
  while (isHoliday(addDays(from, -1))) from = addDays(from, -1);
  while (isHoliday(addDays(to, 1))) to = addDays(to, 1);
  return { from, to };
}

function comingSaturday(today: string): string {
  return addDays(today, 6 - new Date(`${today}T00:00:00Z`).getUTCDay());
}

export interface Turns {
  now: Days;
  next: Days;
  since: string;
}

export function weekendsAt(today: string): Turns {
  const saturday = comingSaturday(today);
  const last = daysOffAround(addDays(saturday, -WEEK));
  const isOn = last.to >= today;
  const first = isOn ? addDays(saturday, -WEEK) : saturday;
  const { from, to } = daysOffAround(first);
  return {
    now: { from: from < today ? today : from, to },
    next: daysOffAround(addDays(first, WEEK)),
    since: addDays(daysOffAround(addDays(first, -WEEK)).to, 1),
  };
}

const weeksAt = (today: string): Turns => ({
  now: { from: today, to: addDays(today, WEEK - 1) },
  next: { from: addDays(today, WEEK), to: addDays(today, 2 * WEEK - 1) },
  since: today,
});

export const turnsAt = (period: Period, today: string): Turns =>
  period === "week" ? weeksAt(today) : weekendsAt(today);
