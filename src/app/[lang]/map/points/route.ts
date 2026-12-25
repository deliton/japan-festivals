import { readQuery } from "@/components/map/period";
import { toFile } from "@/components/map/points";
import { isLang, todayInJapan } from "@/lib/dates";
import { mapEventsFor } from "../../../_data/map";

const HOUR = 3600;
const DAY = 24 * HOUR;

function secondsLeftToday(): number {
  return DAY - ((Math.floor(Date.now() / 1000) + 9 * HOUR) % DAY);
}

export async function GET(request: Request, { params }: RouteContext<"/[lang]/map/points">): Promise<Response> {
  const { lang } = await params;
  const { period, ...rest } = readQuery(Object.fromEntries(new URL(request.url).searchParams));
  if (!isLang(lang) || !period) {
    return Response.json(
      { error: "period must be weekend, month or all" },
      { status: 400, headers: { "X-Robots-Tag": "noindex" } },
    );
  }
  const { events } = mapEventsFor({ period, ...rest }, lang, todayInJapan());
  const left = secondsLeftToday();
  return Response.json(toFile(events), {
    headers: {
      "Cache-Control": `public, max-age=${Math.min(300, left)}, s-maxage=${Math.min(HOUR, left)}`,
      "X-Robots-Tag": "noindex",
    },
  });
}
