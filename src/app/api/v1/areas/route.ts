import { areas, calendarYear } from "@/lib/areas";
import { todayInJapan } from "@/lib/dates";
import { database } from "@/lib/db";

export const revalidate = 60;

export const GET = () => Response.json(areas(database(), calendarYear(todayInJapan())));
