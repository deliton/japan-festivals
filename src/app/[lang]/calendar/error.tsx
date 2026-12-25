"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import styles from "@/components/calendar/calendar.module.css";
import { CALENDAR } from "@/components/calendar/copy";
import { FallenFloat } from "@/components/calendar/fallen-float";
import { MonthHeading } from "@/components/calendar/month-heading";
import ui from "@/components/ui/ui.module.css";

export default function CalendarError({ retry }: { retry: () => void }) {
  const params = useParams<{ lang: string; month?: string }>();
  const lang = params.lang === "en" ? "en" : "ja";
  const words = CALENDAR[lang];
  return (
    <div className={ui.page}>
      <div className={styles.layout}>
        <div className={styles.wall}>
          {params.month && <MonthHeading lang={lang} month={params.month} />}
          <div className={styles.failed} role="alert">
            <FallenFloat lang={lang} />
            <h2>{words.failed}</h2>
            <button type="button" onClick={retry} className={ui.primary}>
              {words.retry}
            </button>
            <Link href={`/${lang}/list`}>{words.list}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
