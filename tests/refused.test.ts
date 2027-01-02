import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

interface Route {
  src: string;
  has: { type: string; key: string; value: string }[];
  mitigate: { action: string };
}

const { routes } = JSON.parse(readFileSync("vercel.json", "utf8")) as { routes: Route[] };

const isRefused = (agent: string, address: string): boolean =>
  routes.some(
    ({ src, has }) => new RegExp(src).test(address) && has.every(({ value }) => new RegExp(`^${value}$`).test(agent)),
  );

const PAGES = [
  "/ja",
  "/robots.txt",
  "/llms.txt",
  "/ja/areas/hyogo/kobe",
  "/en/areas/hyogo/festivals.txt",
  "/ja/events/%E7%A5%9E%E6%88%B8",
  "/en/events/kobe/opengraph-image/home",
];

const refusedTo = (agent: string) => PAGES.filter((address) => isRefused(agent, address));

const WEBKIT = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ";

it.each([
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) Mobile Safari/537.36 (compatible; GoogleOther)",
  `${WEBKIT}bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36`,
  "Mozilla/5.0 (Macintosh) Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
  `${WEBKIT}Claude-SearchBot/1.0; +searchbot@anthropic.com)`,
  `${WEBKIT}Claude-User/1.0; +claude-user@anthropic.com)`,
  "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
  "Y!J-BRW/1.0 (https://support.yahoo-net.jp/PccSearch/s/article/H000007955)",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) Version/27.2 Mobile/15E148 Safari/604.1",
])("refuses nothing to %s", (agent) => {
  expect(refusedTo(agent)).toEqual([]);
});

it.each([`${WEBKIT}ClaudeBot/1.0; +claudebot@anthropic.com)`, `${WEBKIT}GPTBot/1.4; +https://openai.com/gptbot)`])(
  "refuses only the festivals page by page to %s",
  (agent) => {
    expect(refusedTo(agent)).toEqual(PAGES.filter((address) => address.includes("/events/")));
  },
);

it("refuses everything but robots.txt to AhrefsBot", () => {
  const agent = "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)";
  expect(refusedTo(agent)).toEqual(PAGES.filter((address) => address !== "/robots.txt"));
});
