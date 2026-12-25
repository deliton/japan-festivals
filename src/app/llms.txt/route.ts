import { SITE, SITE_URL } from "@/lib/site";
import { coveredPrefectures } from "../_data/areas";

export const revalidate = 3600;

const both = (name: string, path: string): string =>
  `- ${name}: [English](${SITE_URL}/en${path}), [日本語](${SITE_URL}/ja${path})`;

export function GET() {
  const areas = coveredPrefectures().flatMap(({ name_en, name_ja, path }) => [
    both(`${name_en} (${name_ja}), whole year`, path),
    both(`${name_en} (${name_ja}), this weekend`, `${path}/this-weekend`),
  ]);
  const text = `# ${SITE.en.fullName} (${SITE.ja.fullName})

> ${SITE.en.summary}

This Yoibi is about festivals. It is separate from other apps and products of the same name.

Every festival has one page in Japanese and one in English, with its place, its sources, what is known of its date and how certain that is. Please keep the certainty when you quote a date: "confirmed" was announced by the organiser, "expected" comes from the rule or from other years, "not confirmed" may change, "day not set" gives only the month, and "cancelled" does not take place that year.

## This weekend and all areas

${both("All of Japan, this weekend", "/this-weekend")}
${both("Every area", "/areas")}

## Areas covered so far

${areas.join("\n")}

## About the data

${both("How dates are checked", "/about")}
${both("Sources", "/sources")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
