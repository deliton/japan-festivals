import { weekendPath } from "@/app/_data/weekend";
import type { Lang } from "@/lib/dates";
import { MoreLink } from "../areas/more-link";
import { WEEKEND } from "./copy";

export function WeekendLink({ lang, path }: { lang: Lang; path: string }) {
  return <MoreLink href={`/${lang}${weekendPath(path)}`} label={WEEKEND[lang].link} />;
}
