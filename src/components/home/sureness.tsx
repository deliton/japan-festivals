import type { Lang } from "@/lib/dates";
import type { State } from "@/lib/types";
import { ABOUT } from "../about/copy";
import { StateBadge } from "../event/state-badge";
import { LandingSection } from "../landing/section";
import { HOME } from "./copy";
import styles from "./home.module.css";

const SHOWN: readonly State[] = ["confirmed", "expected", "uncertain", "month_only"];

export function Sureness({ lang }: { lang: Lang }) {
  const words = HOME[lang];
  return (
    <LandingSection title={words.sure} more={{ href: `/${lang}/about`, label: words.about }}>
      <ul className={styles.states}>
        {SHOWN.map((state) => (
          <li key={state}>
            <StateBadge state={state} lang={lang} />
            <p>{ABOUT[lang].states[state]}</p>
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}
