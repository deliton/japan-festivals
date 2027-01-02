import { expect, it } from "vitest";
import { factRows } from "@/components/event-page/facts";
import { pageDescription } from "@/components/event-page/meta";
import { plainFestival } from "@/components/event-page/plain";
import { LANGS } from "@/lib/dates";
import { openDatabase } from "@/lib/db";
import { daysAhead } from "@/lib/edition";
import { must } from "@/lib/must";
import { eventDetail, listEvents } from "@/lib/queries";
import type { EventText } from "@/lib/types";
import { SAMPLE } from "./expectations";

const TODAY = "2027-01-01";
const db = openDatabase(SAMPLE);
const details = listEvents(db, {}, 1000).items.map(({ id }) => must(eventDetail(db, id, TODAY)));

const plainOf = (texts: EventText[]) => plainFestival({ ...must(details[0]), texts }, "ja", TODAY);

it.each(LANGS)("tells everything the page of a festival tells in %s", (lang) => {
  expect(details.length).toBeGreaterThan(20);
  for (const detail of details) {
    const plain = plainFestival(detail, lang, TODAY);
    expect(plain).toContain(pageDescription(detail, lang, TODAY, daysAhead(detail, TODAY)));
    for (const { label, value } of factRows(detail, lang))
      expect(plain).toContain(`${label}${lang === "ja" ? "：" : ": "}${value}`);
    const own = detail.texts.find((text) => text.lang === lang);
    for (const text of [own?.about, own?.history]) expect(plain).toContain(text ?? "");
    for (const source of detail.sources) expect(plain).toContain(source[`name_${lang}`]);
  }
});

it("credits a text that someone else wrote", () => {
  const text: EventText = {
    lang: "ja",
    about: "山車が町を回ります。",
    history: null,
    history_subject: null,
    origin: "adapted",
    source_name: "百科",
    source_url: "https://example.org/a",
    source_revision: null,
    licence: "CC BY-SA 4.0",
    licence_url: "https://example.org/licence",
  };
  expect(plainOf([text])).toContain("山車が町を回ります。\n\n文章の出典：百科 https://example.org/a (CC BY-SA 4.0)");
  expect(plainOf([{ ...text, origin: "own" }])).not.toContain("文章の出典");
});
