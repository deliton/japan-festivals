import { areas, calendarYear } from "@/lib/areas";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";

export const dynamic = "force-static";

export const GET = () => Response.json(areas(database(), calendarYear(todayInJapan())));
