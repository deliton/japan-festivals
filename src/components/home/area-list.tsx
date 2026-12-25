import Link from "next/link";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";

interface Area {
  code: string;
  name_ja: string;
  name_en: string;
  events: number;
  path: string;
}

export function countText(count: number, lang: Lang): string {
  if (lang === "ja") return `${count.toLocaleString("ja")}件`;
  return count === 1 ? "1 event" : `${count.toLocaleString("en")} events`;
}

export function AreaList({ areas, lang }: { areas: readonly Area[]; lang: Lang }) {
  return (
    <ul className={ui.rows}>
      {areas.map((area) => (
        <li key={area.code}>
          <Link href={`/${lang}${area.path}`} prefetch={false}>
            <span>{lang === "ja" ? area.name_ja : area.name_en}</span>
            <span className={ui.number}>{countText(area.events, lang)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
