import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { STATES } from "@/lib/types";
import { StateBadge } from "../event/state-badge";
import { HOME } from "./copy";
import styles from "./home.module.css";

export function StateLegend({ lang }: { lang: Lang }) {
  const words = HOME[lang];
  return (
    <section className={styles.legend}>
      <p>
        {words.states} <Link href={`/${lang}/about`}>{words.about}</Link>
      </p>
      <div>
        {STATES.map((state) => (
          <StateBadge key={state} state={state} lang={lang} />
        ))}
      </div>
    </section>
  );
}
