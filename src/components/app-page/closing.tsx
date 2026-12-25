import Link from "next/link";
import type { Lang } from "@/lib/dates";
import { LandingSection } from "../landing/section";
import { SHELL } from "../shell/copy";
import ui from "../ui/ui.module.css";
import styles from "./closing.module.css";
import { APP } from "./copy";

export function Closing({ lang }: { lang: Lang }) {
  const words = APP[lang];
  return (
    <LandingSection title={words.now}>
      <p>{words.nowText}</p>
      <p className={styles.links}>
        <Link href={`/${lang}/list`} className={ui.primary}>
          {SHELL[lang].list}
        </Link>
        <Link href={`/${lang}/calendar`} className={ui.secondary} prefetch={false}>
          {SHELL[lang].calendar}
        </Link>
        <Link href={`/${lang}/map`} className={ui.secondary} prefetch={false}>
          {SHELL[lang].map}
        </Link>
      </p>
      <p className={styles.more}>
        <Link href={`/${lang}/support`}>{words.questions}</Link>
        <Link href={`/${lang}/app/privacy`}>{words.privacy}</Link>
        <Link href={`/${lang}/organisers`}>{words.organisers}</Link>
      </p>
    </LandingSection>
  );
}
