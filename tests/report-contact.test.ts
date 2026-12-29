import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { must } from "@/lib/must";

const SITE = "https://yoibi.example";
const ADDRESS = "hello@yoibi.example";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_CONTACT", ADDRESS);
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", SITE);
  vi.stubEnv("NEXT_PUBLIC_FORMS", "");
});

afterEach(() => vi.unstubAllEnvs());

async function reportPage(lang: "ja" | "en", asked: Record<string, string> = {}): Promise<string> {
  const { default: Page } = await import("@/app/[lang]/report/page");
  const element = await Page({ params: Promise.resolve({ lang }), searchParams: Promise.resolve(asked) });
  return renderToStaticMarkup(createElement("main", null, element));
}

function firstMail(html: string): URL {
  const href = must(html.match(/href="(mailto:[^"]+)"/)?.[1]);
  return new URL(href.replaceAll("&amp;", "&"));
}

test.each(["ja", "en"] as const)("a report from a festival carries its name and address, %s", async (lang) => {
  const { loadEvent } = await import("@/app/_data/event-page");
  const { eventPath } = await import("@/lib/site");
  const { eventName } = await import("@/lib/text");
  const { event } = must(loadEvent("1205"));
  const mail = firstMail(await reportPage(lang, { event: "1205" }));
  expect(mail.pathname).toBe(ADDRESS);
  expect(mail.searchParams.get("subject")).toContain(eventName(event, lang));
  const lines = must(mail.searchParams.get("body")).split("\r\n");
  expect(lines[0]).toContain(eventName(event, lang));
  expect(lines[1]).toContain(`${SITE}${eventPath(event, lang)}`);
});

test("a report about a photo carries its number too", async () => {
  const { loadEvent } = await import("@/app/_data/event-page");
  const photo = must(must(loadEvent("1205")).images[0]);
  const mail = firstMail(await reportPage("ja", { event: "1205", photo: String(photo.id) }));
  expect(mail.searchParams.get("body")).toContain(`写真番号：${photo.id}`);
});

test("a report from anywhere else opens a mail with the festival left to fill in", async () => {
  const mail = firstMail(await reportPage("en"));
  expect(mail.searchParams.get("subject")).toBe("A mistake on Yoibi");
  expect(mail.searchParams.get("body")).toMatch(/^Festival: \r\nPage: \r\n/);
});

test.each(["ja", "en"] as const)("no page says any more that reports are closed, %s", async (lang) => {
  const { ABOUT } = await import("@/components/about/copy");
  const { SUPPORT } = await import("@/components/legal/support-copy");
  const said = [await reportPage(lang), JSON.stringify(ABOUT[lang]), JSON.stringify(SUPPORT[lang])].join();
  expect(said).not.toMatch(/まだ始まっていません|報告を受け付けるページを準備|not open yet|preparing a page to report/);
});
