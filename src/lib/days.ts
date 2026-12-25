import type { DatabaseSync } from "node:sqlite";
import { clauseOf, type Filters } from "./clauses";
import { addDays } from "./dates";
import { all } from "./db";
import type { State } from "./types";

interface Day {
  date: string;
  total: number;
  fireworks: number;
  confirmed: number;
  uncertain: number;
  platinum: number;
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
  is_platinum: number;
}

function rowsOf(db: DatabaseSync, filters: Filters): Row[] {
  const { sql, values } = clauseOf(db, filters);
  return all<Row>(
    db,
    `SELECT start_date, end_date, year, month, state, has_fireworks, is_platinum FROM occurrence
     JOIN event ON event.id = event_id WHERE state <> 'cancelled' AND ${sql.join(" AND ")}`,
    values,
  );
}

type Range = { from: string; to: string };

function eachDay(days: Map<string, Day>, { from, to }: Range, row: Row, change: (day: Day) => void): void {
  if (!row.start_date || !row.end_date) return;
  const last = row.end_date < to ? row.end_date : to;
  for (let date = row.start_date > from ? row.start_date : from; date <= last; date = addDays(date, 1)) {
    const day = days.get(date) ?? { date, total: 0, fireworks: 0, confirmed: 0, uncertain: 0, platinum: 0 };
    days.set(date, day);
    change(day);
  }
}

export function countDays(db: DatabaseSync, filters: Filters & Range): Days {
  const days = new Map<string, Day>();
  const undated = new Map<string, number>();
  for (const row of rowsOf(db, filters)) {
    if (!row.start_date && row.month) {
      const month = `${row.year}-${String(row.month).padStart(2, "0")}`;
      undated.set(month, (undated.get(month) ?? 0) + 1);
    }
    eachDay(days, filters, row, (day) => {
      day.total += 1;
      day.fireworks += row.has_fireworks;
      day.confirmed += Number(row.state === "confirmed");
      day.uncertain += Number(row.state === "uncertain");
    });
  }
  const { from, to, type, states, query, undated: open } = filters;
  for (const row of rowsOf(db, { from, to, type, states, query, undated: open, platinum: true })) {
    eachDay(days, filters, row, (day) => (day.platinum += 1));
  }
  return {
    days: [...days.values()].toSorted((a, b) => a.date.localeCompare(b.date)),
    undated: [...undated]
      .map(([month, total]) => ({ month, total }))
      .toSorted((a, b) => a.month.localeCompare(b.month)),
  };
}
