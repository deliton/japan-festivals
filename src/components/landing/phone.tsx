import type { Lang } from "@/lib/dates";
import styles from "./phone.module.css";

export type Screen = "calendar" | "list" | "map" | "event";

const NAMES: Record<Screen, Record<Lang, string>> = {
  calendar: { ja: "アプリのカレンダー画面", en: "The calendar in the app" },
  list: { ja: "アプリの一覧画面", en: "The list in the app" },
  map: { ja: "アプリの地図画面", en: "The map in the app" },
  event: { ja: "アプリの行事の画面", en: "A festival in the app" },
};

const SIZE = { width: 600, height: 1301 };

export function Phone({ screen, lang, first = false }: { screen: Screen; lang: Lang; first?: boolean | undefined }) {
  const source = (mode: "light" | "dark") => `/app/${screen}-${lang}-${mode}.webp`;
  return (
    <div className={styles.phone}>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={source("dark")} />
        <img
          src={source("light")}
          {...SIZE}
          alt={NAMES[screen][lang]}
          decoding="async"
          loading={first ? "eager" : "lazy"}
        />
      </picture>
    </div>
  );
}
