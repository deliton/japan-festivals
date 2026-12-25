import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { Mascot } from "../brand/mascot";
import { SHELL } from "../shell/copy";
import ui from "../ui/ui.module.css";
import styles from "./app-page.module.css";
import { APP } from "./copy";

export function Closing({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <section className={styles.closing}>
      <Mascot size={208} />
      <div>
        <h2>{words.now}</h2>
        <p>{words.nowText}</p>
        <div className={styles.links}>
          <Link href={`/${lang}/list`} className={ui.primary}>
            {SHELL[lang].list}
          </Link>
          <Link href={`/${lang}/calendar`} className={ui.secondary} prefetch={false}>
            {SHELL[lang].calendar}
          </Link>
          <Link href={`/${lang}/map`} className={ui.secondary} prefetch={false}>
            {SHELL[lang].map}
          </Link>
        </div>
        <p className={styles.more}>
          <Link href={`/${lang}/support`}>{words.questions}</Link>
          <Link href={`/${lang}/organisers`}>{words.organisers}</Link>
        </p>
      </div>
    </section>
  );
}
