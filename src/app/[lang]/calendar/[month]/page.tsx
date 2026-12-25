import type { Metadata } from "next";
import { CalendarPage, calendarMetadata } from "../calendar-page";

type Props = PageProps<"/[lang]/calendar/[month]">;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return calendarMetadata({ ...(await params), params: await searchParams });
}

export default async function Page({ params, searchParams }: Props) {
  return <CalendarPage {...await params} params={await searchParams} />;
}
