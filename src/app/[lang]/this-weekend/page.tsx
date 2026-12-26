import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { coverageText } from "@/components/areas/copy";
import { WEEKEND } from "@/components/weekend/copy";
import { isLang, type Lang } from "@/lib/dates";
import { coveredPrefectures } from "../../_data/areas";
import { type Place, weekendMetadata, WeekendView } from "./weekend-view";

export const dynamic = "force-dynamic";

function japan(lang: Lang): Place {
  const covered = coveredPrefectures();
  const events = covered.reduce((sum, area) => sum + area.events, 0);
  return {
    code: null,
    name: WEEKEND[lang].japan,
    path: "",
    coverage: coverageText(covered, "prefecture", events, lang),
    trail: [],
    listed: events > 0,
  };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/this-weekend">): Promise<Metadata> {
  const { lang } = await params;
  return isLang(lang) ? weekendMetadata(japan(lang), lang) : {};
}

export default async function Page({ params }: PageProps<"/[lang]/this-weekend">) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <WeekendView place={japan(lang)} lang={lang} />;
}
