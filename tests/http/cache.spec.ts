import { expect, it } from "vitest";
import { get, html, json } from "./requests";

async function firstEvent(): Promise<string> {
  const { items } = await json<{ items: { id: number }[] }>("/api/v1/events?from=2027-01-01");
  const moved = await get(`/ja/events/${items[0]?.id}`);
  return moved.headers.get("location") ?? "";
}

it("writes the page of an event and of a town for each visit, and lets the network keep it for an hour", async () => {
  const address = await firstEvent();
  for (const path of [address, address, "/ja/areas/hyogo/kobe", "/en/areas/hyogo/kobe/chuo"]) {
    const answer = await get(path);
    expect(answer.status).toBe(200);
    expect(answer.headers.get("x-nextjs-cache")).toBeNull();
    expect(answer.headers.get("vercel-cdn-cache-control")).toBe("max-age=3600");
  }
});

it("keeps the data of a click inside the site out of the network's copy of the page", async () => {
  const answer = await fetch((await get("/robots.txt")).url.replace("/robots.txt", await firstEvent()), {
    headers: { rsc: "1" },
  });
  expect([answer.status, answer.headers.get("content-type")]).toEqual([200, "text/x-component"]);
  expect(answer.headers.get("vercel-cdn-cache-control")).toBeNull();
});

it("keeps what is on this week out of the network's copies, because it changes at midnight", async () => {
  for (const path of ["/ja/areas/hyogo/this-week", "/ja/areas/hyogo/kobe/this-weekend"]) {
    const answer = await get(path);
    expect([answer.status, answer.headers.get("vercel-cdn-cache-control")]).toEqual([200, null]);
  }
});

it("draws the share picture of an event without storing it, and lets the network keep it for a day", async () => {
  const [, picture = ""] = /property="og:image" content="[^"]*?3000([^"]+)"/.exec(await html(await firstEvent())) ?? [];
  const answer = await get(picture);
  expect([answer.status, answer.headers.get("x-nextjs-cache")]).toEqual([200, null]);
  expect(answer.headers.get("cache-control")).toMatch(/^public, .*s-maxage=/);
});

it("gives every festival of a prefecture as one text in both languages", async () => {
  for (const lang of ["ja", "en"]) {
    const address = `/${lang}/areas/hyogo/festivals.txt`;
    const answer = await get(address);
    expect([answer.status, answer.headers.get("content-type")]).toEqual([200, "text/plain; charset=utf-8"]);
    expect(answer.headers.get("link")).toContain(`/${lang}/areas/hyogo>; rel="canonical"`);
    const text = await answer.text();
    expect(text.match(/^## /gm)?.length).toBe(Number(/\d+/.exec(text.split("\n")[0] ?? "")?.[0]));
    expect(text).toContain("神戸ルミナリエ");
    expect(await html(`/${lang}/areas/hyogo`)).toMatch(
      new RegExp(`rel="alternate" type="text/plain" href="[^"]*${address}"`),
    );
    expect(await html("/llms.txt")).toContain(address);
  }
  expect((await get("/ja/areas/nowhere/festivals.txt")).status).toBe(404);
});
