import type { DatabaseSync } from "node:sqlite";
import { expect } from "vitest";
import { must } from "@/lib/must";
import { eventDetail, listEvents } from "@/lib/queries";
import { matchExpression } from "@/lib/search";
import { ruleText } from "@/lib/text";

export const SAMPLE = "tests/sample/db/yoibi.sqlite";

export function expectFound(db: DatabaseSync, query: string, name: string): void {
  expect(listEvents(db, { query }).items.map((event) => event.name_ja)).toContain(name);
}

export function expectSearchLikeScan(db: DatabaseSync, words: string[]): void {
  for (const word of words) {
    const scan = db
      .prepare("SELECT id FROM event WHERE name_ja LIKE '%' || ? || '%'")
      .all(word)
      .map((row) => row.id);
    const index = db.prepare("SELECT rowid AS id FROM event_search WHERE event_search MATCH ?");
    const hits = index.all(`name : (${matchExpression(word)})`).map((row) => row.id);
    expect(scan.length, word).toBeGreaterThan(0);
    expect(hits, word).toEqual(expect.arrayContaining(scan));
  }
}

export function expectRuleSentences(db: DatabaseSync): void {
  for (const { id } of listEvents(db, {}, 100_000).items) {
    const { rule } = must(eventDetail(db, id, "2027-01-01"));
    if (!rule || ["none", "month_only"].includes(rule.kind)) continue;
    for (const lang of ["ja", "en"] as const) expect(ruleText(rule, lang), `${id} ${rule.kind}`).toMatch(/^\S.*[^ ]$/);
  }
}
