import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { calendarMonth, monthToShow, openMonths, stateCounts } from "@/app/_data/calendar";
import { type Chosen, chosenScope, type SearchParams } from "@/app/_data/calendar-scope";
import type { Scope } from "@/app/_data/spans";
import { CalendarView } from "@/components/calendar/calendar-view";
import { CALENDAR, fullMonth, statesText } from "@/components/calendar/copy";
import type { LegendScope } from "@/components/calendar/legend";
import { countText } from "@/components/home/area-list";
import ui from "@/components/ui/ui.module.css";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { alternates, pageGraph } from "@/lib/site";
import { STATE_LABEL } from "@/lib/text";

const today = cache(() => todayInJapan());

const nameOf = (scope: Scope, lang: Lang) =>
  scope.kind === "area" ? (lang === "ja" ? scope.name_ja : scope.name_en) : null;

function shown(scope: Scope, lang: Lang): LegendScope {
  const name = nameOf(scope, lang);
  if (name !== null) return { kind: "area", name };
  return { kind: scope.kind === "near" ? "near" : "all" };
}

interface Asked {
  lang: string;
  month?: string | undefined;
  params: SearchParams;
}

interface Route {
  params: Promise<{ lang: string; month?: string }>;
  searchParams: Promise<SearchParams>;
}

const askedBy = async ({ params, searchParams }: Route): Promise<Asked> => ({
  ...(await params),
  params: await searchParams,
});

function resolve({ lang, month, params }: Asked): { lang: Lang; month: string; chosen: Chosen } | null {
  const chosen = chosenScope(params);
  if (!isLang(lang) || !chosen) return null;
  if (month !== undefined && !openMonths(today())(month)) return null;
  return { lang, month: month ?? monthToShow(chosen, params, today()), chosen };
}

export async function generateMetadata(route: Route): Promise<Metadata> {
  const asked = await askedBy(route);
  const found = resolve(asked);
  if (!found) return {};
  const { lang, month, chosen } = found;
  const counts = stateCounts(chosen, month);
  const states = counts.map(({ state, count }) => ({ label: STATE_LABEL[state][lang], count }));
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const name = nameOf(chosen.scope, lang);
  const title = CALENDAR[lang].title(fullMonth(month, lang), name);
  const description = CALENDAR[lang].description(
    fullMonth(month, lang),
    name,
    countText(total, lang),
    statesText(states, lang),
  );
  const path = `/calendar/${month}`;
  const indexable = Object.keys(asked.params).length === 0 && total > 0;
  return {
    title,
    description,
    openGraph: pageGraph(lang, { title, description }, `/${lang}${path}`),
    ...(indexable ? { alternates: alternates(lang, path) } : { robots: { index: false, follow: true } }),
  };
}

export async function CalendarPage(route: Route) {
  const asked = await askedBy(route);
  const found = resolve(asked);
  if (!found) notFound();
  const { lang, month, chosen } = found;
  return (
    <div className={ui.page}>
      <CalendarView
        lang={lang}
        calendar={calendarMonth(month, chosen, asked.params, today())}
        scope={shown(chosen.scope, lang)}
        query={chosen.query}
        tier={chosen.tier}
        onMonthPage={asked.month !== undefined}
      />
    </div>
  );
}
