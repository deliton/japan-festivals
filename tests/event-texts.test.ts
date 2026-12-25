import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { loadEvent } from "@/app/_data/event-page";
import { Texts } from "@/components/event-page/texts";
import type { Lang } from "@/lib/dates";
import { must } from "@/lib/must";
import type { EventDetail, EventText } from "@/lib/types";

const WATATSUMI = must(loadEvent("1205"));
const HANABI = must(loadEvent("1423"));
const LUMINARIE = must(loadEvent("1045"));
const OWN: EventText = {
  lang: "ja",
  about: "この祭りの説明です。",
  history: "この祭りの由来です。",
  history_subject: "festival",
  origin: "own",
  source_name: null,
  source_url: null,
  source_revision: null,
  licence: "own",
  licence_url: null,
  sources: [
    {
      name: "Wikipedia",
      title: "見本 (祭り)",
      url: "https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%9C%AC_(%E7%A5%AD%E3%82%8A)",
      revision: "1",
    },
    { name: "見本市", title: null, url: "https://example.jp/a", revision: null },
    { name: "見本市", title: null, url: "https://example.jp/b", revision: null },
  ],
};
const MISSING = "この祭りそのものの説明は、まだ見つかっていません。";

const page = (detail: EventDetail, lang: Lang = "ja") => renderToStaticMarkup(createElement(Texts, { detail, lang }));
const headings = (markup: string) => [...markup.matchAll(/<h2>(.*?)<\/h2>/g)].map(([, title]) => title);
const withText = (change: Partial<EventText>) => ({ ...WATATSUMI, texts: [{ ...OWN, ...change }] });

describe("the texts of a page", () => {
  it("go from this festival to its shrine and to festivals of its kind", () => {
    const markup = page(withText({}));
    expect(headings(markup)).toEqual(["どんな祭り？", "由来と歴史", "神社について", "この種の祭り：盆踊り"]);
    expect(markup).not.toContain(MISSING);
    expect(markup).toContain("祭りではなく、会場についての文章です。");
    expect(markup).toContain("この種の行事の一般的な説明です。");
  });

  it("say first when nothing is known of the festival itself", () => {
    expect(page(WATATSUMI).indexOf(MISSING)).toBeLessThan(page(WATATSUMI).indexOf("神社について"));
    expect(headings(page(WATATSUMI, "en"))).toEqual(["About the shrine", "This kind of festival: Bon dance"]);
    expect(page(WATATSUMI, "en")).toContain("We have not found a description of this festival itself yet.");
    expect(page(HANABI)).toContain("この花火大会そのものの説明は、まだ見つかっていません。");
  });

  it("show the shrine once, in its own text", () => {
    const place = { history_subject: "place" as const, history: "短い由来です。" };
    const markup = page(withText(place));
    expect(headings(markup)).toEqual(["どんな祭り？", "神社について", "この種の祭り：盆踊り"]);
    expect(markup).not.toContain("短い由来です。");
    expect(page({ ...withText(place), place_texts: [] })).toContain("短い由来です。");
    expect(page(withText({ ...place, about: null }))).toContain(MISSING);
  });

  it("leave out what there is not", () => {
    expect(LUMINARIE.kind).toBeNull();
    expect(headings(page(LUMINARIE))).toEqual([]);
  });
});

describe("the sources of a text", () => {
  it("stand under it with a link, whichever level it is", () => {
    const markup = page(withText({}));
    expect(markup).toContain('<a href="https://ja.wikipedia.org/wiki/%E8%A6%8B%E6%9C%AC_(%E7%A5%AD%E3%82%8A)"');
    expect(markup).toContain(">Wikipedia「見本 (祭り)」</a>");
    expect(markup).toContain('<a href="https://example.jp/a" rel="noopener">見本市</a>');
    expect(markup).toContain('<a href="https://example.jp/b" rel="noopener">見本市 (2)</a>');
    expect(markup).toContain(">Wikipedia「盆踊り」</a></span><span>、");
    expect(markup).toContain(">神戸市ウェブサイト</a>");
    expect(markup.match(/参考：/g)).toHaveLength(3);
    expect(page(WATATSUMI, "en")).toContain(">Wikipedia, “盆踊り”</a>");
  });

  it("are left to the credits when the text is borrowed", () => {
    expect(page(withText({ origin: "adapted", sources: [] })).match(/参考：/g)).toHaveLength(2);
    expect(page(withText({ history: null })).match(/参考：/g)).toHaveLength(3);
    expect(page(withText({ sources: [] })).match(/参考：/g)).toHaveLength(2);
  });
});
