import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import ui from "../ui/ui.module.css";
import { APP } from "./copy";
import styles from "./frame.module.css";
import { SCREEN_SIZE, SCREENS, type ScreenKey } from "./screens";

interface Props {
  screen: ScreenKey;
  lang: Lang;
  children: ReactNode;
}

function Idea({ screen, lang, children }: Props) {
  const words = APP[lang];
  return (
    <figure className={styles.figure}>
      <div className={styles.unfinished}>
        <span className={styles.tag}>{words.comingScreen}</span>
        <p className={styles.title}>{words.screens[screen]}</p>
        {children}
      </div>
      <figcaption className={ui.muted}>{words.frameNote}</figcaption>
    </figure>
  );
}

export function Frame(props: Props) {
  const { screen, lang } = props;
  const picture = SCREENS.find(({ key }) => key === screen)?.picture;
  if (!picture) return <Idea {...props} />;
  return (
    <figure className={styles.figure}>
      <img
        src={picture[lang]}
        alt={APP[lang].screens[screen]}
        {...SCREEN_SIZE}
        loading="lazy"
        decoding="async"
        className={styles.picture}
      />
    </figure>
  );
}
