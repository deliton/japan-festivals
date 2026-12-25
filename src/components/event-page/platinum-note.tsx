import type { Lang } from "@/lib/dates";
import { PlatinumMark } from "../event/platinum";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { CRITERIA, EVENT_PAGE } from "./copy";
import { Sheet } from "./sheet";
import styles from "./sheet.module.css";
import type { EventDetail } from "@/lib/types";

export const PLATINUM_ID = "about-platinum";

export function PlatinumNote({ platinum, lang }: { platinum: EventDetail["platinum"]; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const met = new Map(platinum.map((item) => [item.criterion, item]));
  return (
    <Sheet id={PLATINUM_ID} title={words.platinum} lang={lang}>
      <div className={styles.mark}>
        <PlatinumMark size={48} />
        <p>{words.platinumLead}</p>
      </div>
      <ul className={styles.criteria}>
        {CRITERIA.map((criterion) => {
          const proof = met.get(criterion.key);
          return (
            <li key={criterion.key} className={proof ? styles.met : undefined}>
              <span className={styles.box}>{proof && <Icon name="check" size={16} weight={3} />}</span>
              <div>
                <span className={ui.visuallyHidden}>{proof ? words.met : words.unmet}</span>
                <strong>{criterion[lang]}</strong>
                {proof && (
                  <p>
                    {lang === "ja" ? proof.statement_ja : proof.statement_en}
                    <br />
                    <a href={proof.source_url} rel="nofollow noopener">
                      {words.source}
                      {words.colon}
                      {new URL(proof.source_url).hostname}
                    </a>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
