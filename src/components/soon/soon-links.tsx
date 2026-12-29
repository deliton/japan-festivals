import { soonPath } from "@/app/_data/soon";
import type { Lang } from "@/lib/dates";
import { MoreLink } from "../areas/more-link";
import { SOON } from "./copy";
import { type Period, PERIODS } from "./days";

export function SoonLinks({ lang, path, except }: { lang: Lang; path: string; except?: Period }) {
  return PERIODS.filter((period) => period !== except).map((period) => (
    <MoreLink key={period} href={`/${lang}${soonPath(path, period)}`} label={SOON[period][lang].link} />
  ));
}
