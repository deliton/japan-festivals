import type { Lang } from "@/lib/dates";
import { Fireworks } from "../motion/fireworks";
import type { SkyName } from "../motion/skies";
import styles from "./scene.module.css";

const HEIGHTS: Record<SkyName, number> = { home: 480, app: 1000 };

export function Scene({ lang, name, className }: { lang: Lang; name: SkyName; className: string | undefined }) {
  const picture = { width: 1600, height: HEIGHTS[name], loading: "lazy" } as const;
  return (
    <div className={`${styles.scene} ${className}`}>
      <img src={`/art/${name}-day.svg`} alt="" {...picture} className={styles.day} />
      <div className={styles.night}>
        <Fireworks lang={lang} sky={name} className={styles.sky}>
          <img src={`/art/${name}-sky.svg`} alt="" {...picture} />
        </Fireworks>
        <img src={`/art/${name}-skyline.svg`} alt="" {...picture} className={styles.skyline} />
      </div>
    </div>
  );
}
