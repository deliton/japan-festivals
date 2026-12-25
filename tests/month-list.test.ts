import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MonthList } from "@/components/areas/month-list";
import { planYear } from "@/components/areas/year";
import { openDatabase } from "@/lib/db";
import { must } from "@/lib/must";
import { listEvents } from "@/lib/queries";
import { SAMPLE } from "./expectations";

const shrine = must(listEvents(openDatabase(SAMPLE), { query: "塩屋 盆踊り" }).items[0]);
const events = Array.from({ length: 9 }, (_, index) => ({
  ...shrine,
  occurrence_id: index,
  slug_ja: `festival-${index}`,
  address_ja: null,
  town_ja: "林二丁目",
}));

const page = (withWard: boolean) =>
  renderToStaticMarkup(
    createElement(MonthList, { plan: planYear(events), lang: "ja", withWard, hrefOf: (month) => `/more/${month}` }),
  );

describe("the festivals of an area by month", () => {
  it("are all linked on the page of a town or ward, with their town", () => {
    expect(page(false).match(/\/ja\/events\/festival-\d/g)).toHaveLength(9);
    expect(page(false)).not.toContain("/more/8");
    expect(page(false)).toContain(">林二丁目<");
  });

  it("stop at seven on the page of a city whose wards list them all", () => {
    expect(page(true).match(/\/ja\/events\/festival-\d/g)).toHaveLength(7);
    expect(page(true)).toContain("/more/8");
  });
});
