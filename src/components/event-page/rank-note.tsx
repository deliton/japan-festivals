import type { Lang } from "@/lib/dates";
import type { Rank, TierReason } from "@/lib/types";
import { rankName } from "../rank/copy";
import { Medal } from "../rank/medal";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { EVENT_PAGE } from "./copy";
import { CRITERIA, RANK_NOTE, RANK_NOTE_ID } from "./rank-copy";
import { Sheet } from "./sheet";
import styles from "./sheet.module.css";

const RANKS: readonly Rank[] = [3, 2, 1];

function Rules({ lang }: { lang: Lang }) {
  return (
    <ul className={styles.ranks}>
      {RANKS.map((rank) => (
        <li key={rank}>
          <Medal rank={rank} size={32} />
          <p>
            <strong>{rankName(rank, lang)}</strong>
            <br />
            {RANK_NOTE[lang].rules[rank]}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Reason({ reason, lang }: { reason: TierReason; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  return (
    <p>
      {reason[`statement_${lang}`]}
      <br />
      <a href={reason.source_url} rel="nofollow noopener">
        {words.source}
        {words.colon}
        {reason[`source_${lang}`]}
      </a>
    </p>
  );
}

function Criterion({ number, reasons, lang }: { number: number; reasons: readonly TierReason[]; lang: Lang }) {
  const words = EVENT_PAGE[lang];
  const isMet = reasons.some(({ counts }) => counts === 1);
  return (
    <li className={isMet ? styles.met : undefined}>
      <span className={styles.box}>{isMet && <Icon name="check" size={16} weight={3} />}</span>
      <div>
        <span className={ui.visuallyHidden}>{isMet ? words.met : words.unmet}</span>
        <strong>
          {number}. {CRITERIA[number - 1]?.[lang]}
        </strong>
        {reasons.map((reason) => (
          <Reason key={reason.statement_ja} reason={reason} lang={lang} />
        ))}
      </div>
    </li>
  );
}

export function RankNote({ tier, reasons, lang }: { tier: Rank; reasons: readonly TierReason[]; lang: Lang }) {
  const words = RANK_NOTE[lang];
  return (
    <Sheet id={RANK_NOTE_ID} title={words.title} lang={lang}>
      <Rules lang={lang} />
      <p className={ui.muted}>{words.crowds}</p>
      <p className={styles.this}>{words.this(tier)}</p>
      <ul className={styles.criteria}>
        {CRITERIA.map(({ key }, index) => (
          <Criterion
            key={key}
            number={index + 1}
            reasons={reasons.filter(({ criterion }) => criterion === key)}
            lang={lang}
          />
        ))}
      </ul>
    </Sheet>
  );
}
