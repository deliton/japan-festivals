import { afterEach, expect, it, vi } from "vitest";
import { countVisits, perPage } from "@/lib/visits";

const view = (path: string) => ({ type: "pageview", url: `https://yoibi.jp${path}` });

afterEach(() => {
  vi.unstubAllGlobals();
});

it("leaves positions, searches and filters out of what is counted", () => {
  expect(perPage()(view("/ja?near=34.65,134.99"))).toEqual(view("/ja"));
  expect(perPage()(view("/en/list?q=ebisu&kind=fireworks#main"))).toEqual(view("/en/list"));
});

it("counts a page once while only its filters change, and again after another page", () => {
  const send = perPage();
  const sent = ["/ja/list", "/ja/list?q=戎", "/ja/calendar", "/ja/list"].map((path) => send(view(path))?.url);
  expect(sent).toEqual([view("/ja/list").url, undefined, view("/ja/calendar").url, view("/ja/list").url]);
});

it("loads the counter once, with the change to addresses already waiting for it", () => {
  const page: Pick<Window, "va" | "vaq"> = {};
  const added: { src?: string; waiting?: number | undefined }[] = [];
  vi.stubGlobal("window", page);
  vi.stubGlobal("document", {
    querySelector: (rule: string) => added.find(({ src }) => rule === `script[src="${src}"]`) ?? null,
    createElement: () => ({}),
    head: { append: (script: object) => added.push(Object.assign(script, { waiting: page.vaq?.length })) },
  });
  countVisits();
  countVisits();
  expect(added).toEqual([{ src: "/_vercel/insights/script.js", defer: true, waiting: 1 }]);
  expect(page.vaq?.[0]?.[1](view("/ja?near=34.65,134.99"))).toEqual(view("/ja"));
});
