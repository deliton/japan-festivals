import type { Lang } from "@/lib/dates";
import styles from "./phone.module.css";

export type Screen = "calendar" | "list" | "map" | "event";

const NAMES: Record<Screen, Record<Lang, string>> = {
  calendar: { ja: "アプリのカレンダー画面", en: "The calendar in the app" },
  list: { ja: "アプリの一覧画面", en: "The list in the app" },
  map: { ja: "アプリの地図画面", en: "The map in the app" },
  event: { ja: "アプリの行事の画面", en: "A festival in the app" },
};

export const CAPTURED: readonly Screen[] = ["calendar", "list", "map", "event"];

export const captureOf = (screen: Screen, lang: Lang, mode: "light" | "dark"): string =>
  `/app/${screen}-${lang}-${mode}.webp`;

const SIZE = { width: 720, height: 1561 };

export function Phone({ screen, lang, first = false }: { screen: Screen; lang: Lang; first?: boolean | undefined }) {
  if (!CAPTURED.includes(screen)) return null;
  return (
    <div className={styles.phone}>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet={captureOf(screen, lang, "dark")} />
        <img
          src={captureOf(screen, lang, "light")}
          {...SIZE}
          alt={NAMES[screen][lang]}
          decoding="async"
          loading={first ? "eager" : "lazy"}
        />
      </picture>
    </div>
  );
}
