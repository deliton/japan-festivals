import { ahead } from "@/app/_data/landing";
import type { Lang } from "@/lib/dates";
import { DayNight } from "../landing/day-night";
import type { ShotName } from "../landing/shots";
import { Icon } from "../ui/icon";
import { HOME } from "./copy";
import styles from "./hero.module.css";
import { NearMe } from "./near-me";
import { opening, slideOf } from "./slides";
import { Stage } from "./stage";

const DAY: readonly ShotName[] = ["horikawa", "planting", "hirano", "boats", "castle"];
const NIGHT: readonly ShotName[] = ["imamiya", "nankinmachi", "boats", "kishiwada", "yodogawa"];

export const HERO_SHOTS: readonly ShotName[] = [...DAY, ...NIGHT];

function Find({ lang }: { lang: Lang }) {
  const words = HOME[lang];
  return (
    <div className={styles.find}>
      <h1>
        {words.headline.map((line) => (
          <span key={line}>
            {line}
            {lang === "en" && " "}
          </span>
        ))}
      </h1>
      <p className={styles.lead}>{words.lead}</p>
      <form action={`/${lang}/list`} role="search" className={styles.search}>
        <label>
          <Icon name="search" />
          <input
            type="search"
            name="q"
            aria-label={words.search}
            placeholder={words.searchHint}
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
        <NearMe lang={lang} />
      </form>
    </div>
  );
}

function Plain({ today }: { today: string }) {
  return (
    <div className={styles.plain}>
      <DayNight day="horikawa" night="yodogawa" today={today} fills="screen" first />
    </div>
  );
}

export function Hero({ lang, today }: { lang: Lang; today: string }) {
  const day = ahead(DAY, today);
  const night = ahead(NIGHT, today);
  const slides = (shown: typeof day) => shown.map((each) => slideOf(each, lang, today));
  return (
    <div className={styles.hero} data-night="">
      <div className={styles.shade} />
      <Find lang={lang} />
      {(day.length === 0 || night.length === 0) && <Plain today={today} />}
      <Stage lang={lang} theme="day" slides={slides(day)} start={opening(day, undefined, today)} built={today} />
      <Stage lang={lang} theme="night" slides={slides(night)} start={opening(night, "yodogawa", today)} built={today} />
    </div>
  );
}
