import { calendarDay } from "@/components/event-page/dates";
import { plainFestival } from "@/components/event-page/plain";
import { isLang, type Lang, todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";
import { eventDetail } from "@/lib/queries";
import { eventPath, SITE_URL } from "@/lib/site";
import { eventsIn } from "../../../../_data/area-events";
import { findPrefecture, type PrefectureAreas } from "../../../../_data/areas";

export const dynamic = "force-static";

export const generateStaticParams = () => [];

const OPENING = {
  ja: (name: string, count: number, today: string) =>
    `# ${name}の祭りと花火、全${count}件\n\n${today}時点の内容です。「日程確定」は主催者が発表した日付、「例年の見込み」は決まりや過去の年から見込んだ日付です。`,
  en: (name: string, count: number, today: string) =>
    `# Every festival and fireworks display in ${name}: ${count}\n\nAs of ${today}. "Confirmed" dates were announced by the organiser, and "expected" dates come from the rule or from other years.`,
};

function festivalsOf({ code }: PrefectureAreas, lang: Lang, today: string): string[] {
  const ids = new Set(eventsIn(code).map(({ id }) => id));
  return [...ids].flatMap((id) => {
    const detail = eventDetail(database(), id, today);
    return detail ? [`${plainFestival(detail, lang, today)}\n\n${SITE_URL}${eventPath(detail.event, lang)}`] : [];
  });
}

export async function GET(_: Request, { params }: RouteContext<"/[lang]/areas/[prefecture]/festivals.txt">) {
  const { lang, prefecture: slug } = await params;
  const prefecture = findPrefecture(slug);
  if (!isLang(lang) || !prefecture) return new Response(null, { status: 404 });
  const today = todayInJapan();
  const festivals = festivalsOf(prefecture, lang, today);
  const opening = OPENING[lang](prefecture[`name_${lang}`], festivals.length, calendarDay(today, lang));
  return new Response([opening, ...festivals].join("\n\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      Link: `<${SITE_URL}/${lang}${prefecture.path}>; rel="canonical"`,
    },
  });
}
