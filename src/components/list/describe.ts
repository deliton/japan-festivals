import type { CoveredPrefecture } from "@/app/_data/list";
import { type Lang, rangeText } from "@/lib/dates";
import { STATE_LABEL, TYPE_LABEL } from "@/lib/text";
import type { ListAddress } from "./address";
import { LIST } from "./copy";

export interface Condition {
  label: string;
  without: Partial<ListAddress>;
}

function datesText({ from, to }: ListAddress, lang: Lang): string | null {
  const words = LIST[lang];
  if (from && to) return rangeText(from, to, lang);
  if (from) return words.fromDay(rangeText(from, from, lang));
  return to ? words.toDay(rangeText(to, to, lang)) : null;
}

function areaText({ prefecture, city }: ListAddress, lang: Lang, areas: readonly CoveredPrefecture[]): string | null {
  const code = city ?? prefecture;
  if (!code) return null;
  const area = areas.flatMap((item) => [item, ...item.cities]).find((item) => item.code === code);
  if (!area) return LIST[lang].uncovered;
  return lang === "ja" ? area.name_ja : area.name_en;
}

export function conditionsOf(address: ListAddress, lang: Lang, areas: readonly CoveredPrefecture[]): Condition[] {
  const words = LIST[lang];
  const { q, type, scales, platinum, states, undated, radius } = address;
  const found: [string | null | undefined | false, Partial<ListAddress>][] = [
    [datesText(address, lang), { from: undefined, to: undefined }],
    [q && words.quoted(q), { q: undefined }],
    [areaText(address, lang, areas), { prefecture: undefined, city: undefined }],
    [radius ? words.within(radius) : null, { radius: undefined }],
    [type && TYPE_LABEL[type][lang], { type: undefined }],
    [platinum && words.platinum, { platinum: false }],
    [scales.map((scale) => words.scales[scale]).join(lang === "ja" ? "と" : ", "), { scales: [] }],
    [states.map((state) => STATE_LABEL[state][lang]).join(lang === "ja" ? "と" : ", "), { states: [] }],
    [undated === false && `${words.names.undated}${lang === "ja" ? "を除く" : " left out"}`, { undated: undefined }],
  ];
  return found.flatMap(([label, without]) => (label ? [{ label, without }] : []));
}

export const joined = (labels: readonly string[], lang: Lang): string => labels.join(lang === "ja" ? "・" : " · ");
