import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters } from "./clauses";
import { addDays } from "./dates";
import { all } from "./db";
import { tierOfItsDays } from "./rank";
import type { State, Tier } from "./types";

interface Day {
  date: string;
  total: number;
  fireworks: number;
  confirmed: number;
  uncertain: number;
  tier: Tier;
}

export interface Days {
  days: Day[];
  undated: { month: string; total: number }[];
}

interface Row {
  start_date: string | null;
  end_date: string | null;
  year: number;
  month: number | null;
  state: State;
  has_fireworks: number;
  tier: Tier;
}

function rowsOf(db: DatabaseSync, filters: Filters): Row[] {
  const { sql, values } = clauseOf(db, filters);
  return all<Row>(
    db,
    `SELECT start_date, end_date, year, month, state, has_fireworks, tier FROM occurrence
     JOIN event ON event.id = event_id WHERE state <> 'cancelled' AND ${sql.join(" AND ")}`,
    values,
  );
}

type Range = { from: string; to: string };

function eachDay(days: Map<string, Day>, { from, to }: Range, row: Row, change: (day: Day) => void): void {
  if (!row.start_date || !row.end_date) return;
  const last = row.end_date < to ? row.end_date : to;
  for (let date = row.start_date > from ? row.start_date : from; date <= last; date = addDays(date, 1)) {
    const day = days.get(date) ?? { date, total: 0, fireworks: 0, confirmed: 0, uncertain: 0, tier: 0 };
    days.set(date, day);
    change(day);
  }
}

export function countDays(db: DatabaseSync, filters: Filters & Range): Days {
  const days = new Map<string, Day>();
  const undated = new Map<string, number>();
  for (const row of rowsOf(db, filters)) {
    const tier = tierOfItsDays(row);
    if (!row.start_date && row.month) {
      const month = `${row.year}-${String(row.month).padStart(2, "0")}`;
      undated.set(month, (undated.get(month) ?? 0) + 1);
    }
    eachDay(days, filters, row, (day) => {
      day.total += 1;
      day.fireworks += row.has_fireworks;
      day.confirmed += Number(row.state === "confirmed");
      day.uncertain += Number(row.state === "uncertain");
      if (tier > day.tier) day.tier = tier;
    });
  }
  return {
    days: [...days.values()].toSorted((a, b) => a.date.localeCompare(b.date)),
    undated: [...undated]
      .map(([month, total]) => ({ month, total }))
      .toSorted((a, b) => a.month.localeCompare(b.month)),
  };
}
