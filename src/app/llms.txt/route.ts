import { PERIODS } from "@/components/soon/days";
import { SITE, SITE_URL } from "@/lib/site";
import type { Area } from "../_data/area-tree";
import { coveredPrefectures, regions } from "../_data/areas";
import { soonPath } from "../_data/soon";

export const revalidate = 3600;

const links = (path: string): string => `[English](${SITE_URL}/en${path}), [日本語](${SITE_URL}/ja${path})`;

const both = (name: string, path: string): string => `- ${name}: ${links(path)}`;

const soonLinks = (path: string): string[] =>
  PERIODS.map((period) => `this ${period} ${links(soonPath(path, period))}`);

const line = ({ name_en, name_ja, path }: Pick<Area, "name_en" | "name_ja" | "path">): string =>
  `- ${name_en} (${name_ja}): ${[...soonLinks(path), `whole year ${links(path)}`].join("; ")}`;

export function GET() {
  const wide = regions().map(line).join("\n");
  const areas = coveredPrefectures()
    .map((area) => `${line(area)}; every festival in one text ${links(`${area.path}/festivals.txt`)}`)
    .join("\n");
  const text = `# ${SITE.en.fullName} (${SITE.ja.fullName})

> ${SITE.en.summary}

This Yoibi is about festivals. It is separate from other apps and products of the same name.

Every festival has one page in Japanese and one in English, with its place, its sources, what is known of its date and how certain that is. Please keep the certainty when you quote a date: "confirmed" was announced by the organiser, "expected" comes from the rule or from other years, "not confirmed" may change, "day not set" gives only the month, and "cancelled" does not take place that year.

The pages "this week" and "this weekend" answer what is on in a place now. "This week" is the seven days from today in Japan, followed by the seven days after. Each festival is listed with its name, days, venue and how certain the date is. A city has the same pages: add /this-week or /this-weekend to its address, as in ${SITE_URL}/en/areas/kyoto/kyoto/this-week.

## All of Japan

- Festivals in Japan: ${soonLinks("").join("; ")}
${both("Every area", "/areas")}

## Regions

${wide}

## Prefectures

${areas}

## About the data

${both("How dates are checked", "/about")}
${both("Sources", "/sources")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
