import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import sheet from "../ui/sheet.module.css";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import styles from "./sheet.module.css";

interface Props {
  id: string;
  title: string;
  lang: Lang;
  children: ReactNode;
}

export function Sheet({ id, title, lang, children }: Props) {
  return (
    <div
      id={id}
      popover="auto"
      role="dialog"
      aria-labelledby={`${id}-title`}
      className={`${sheet.sheet} ${styles.sheet}`}
    >
      <div className={sheet.head}>
        <h2 id={`${id}-title`}>{title}</h2>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          className={ui.round}
          aria-label={EVENT_PAGE[lang].close}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </div>
  );
}
