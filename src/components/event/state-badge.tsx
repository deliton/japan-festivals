import type { Lang } from "@/lib/dates";
import { STATE_LABEL } from "@/lib/text";
import type { State } from "@/lib/types";
import { Icon } from "../ui/icon";
import styles from "./badges.module.css";

export function StateBadge({ state, lang }: { state: State; lang: Lang }) {
  return (
    <span className={`${styles.state} ${styles[state]}`}>
      <Icon name={state} size={14} weight={2} />
      {STATE_LABEL[state][lang]}
    </span>
  );
}
