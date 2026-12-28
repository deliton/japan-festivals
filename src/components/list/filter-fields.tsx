"use client";

import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { RANK_NAMES, STATES, TYPES } from "@/lib/types";
import { TypeIcon } from "../event/type-icon";
import { RANK } from "../rank/copy";
import { RankChoice } from "../rank/medal";
import type { ListAddress } from "./address";
import { Choice, Group, toggled } from "./choice";
import { LIST } from "./copy";
import segments from "../rank/rank.module.css";
import styles from "./filters.module.css";
import type { Draft } from "./use-draft";
import { rangeOf, WHENS, type When } from "./when";

export interface FieldProps {
  lang: Lang;
  draft: Draft;
  change: (patch: Partial<ListAddress>, when?: When) => void;
}

export function TypeField({ lang, draft, change }: FieldProps) {
  const chosen = draft.address.type ? [draft.address.type] : [];
  return (
    <Group title={LIST[lang].type}>
      {TYPES.map((type) => (
        <Choice
          key={type}
          name="type"
          value={type}
          checked={chosen.length === 0 || chosen.includes(type)}
          onChange={(on) => change({ type: toggled(TYPES, chosen, type, on)[0] })}
        >
          <TypeIcon type={type} />
          {TYPE_LABEL[type][lang]}
        </Choice>
      ))}
    </Group>
  );
}

export function WhenField({ lang, draft, change, today }: FieldProps & { today: string }) {
  const words = LIST[lang];
  return (
    <Group title={words.when}>
      {WHENS.map((when) => (
        <Choice
          key={when}
          kind="radio"
          name="when"
          value={when}
          checked={draft.when === when}
          onChange={() => change(when === "dates" ? {} : rangeOf(when, today), when)}
        >
          {words.whens[when]}
        </Choice>
      ))}
      <div className={styles.dates}>
        {(["from", "to"] as const).map((name) => (
          <label key={name}>
            {words[name]}
            <input
              type="date"
              name={name}
              min={name === "to" ? draft.address.from : undefined}
              value={draft.address[name] ?? ""}
              onChange={(event) => change({ [name]: event.target.value || undefined }, "dates")}
            />
          </label>
        ))}
      </div>
    </Group>
  );
}

export function RankField({ lang, draft, change }: FieldProps) {
  const { tier } = draft.address;
  return (
    <fieldset className={styles.group}>
      <legend>{RANK[lang].rank}</legend>
      <div className={`${segments.segments} ${styles.ranks}`}>
        {[undefined, ...RANK_NAMES].map((name) => (
          <label key={name ?? "all"}>
            <input
              type="radio"
              name="tier"
              value={name ?? ""}
              checked={tier === name}
              onChange={() => change({ tier: name })}
            />
            <RankChoice name={name} lang={lang} />
          </label>
        ))}
      </div>
      <p className={styles.hint}>{LIST[lang].rankHint}</p>
    </fieldset>
  );
}

export function StateField({ lang, draft, change }: FieldProps) {
  const words = LIST[lang];
  const { states } = draft.address;
  const others = (states.length === 0 ? STATES : states).filter((state) => state !== "uncertain");
  return (
    <fieldset className={styles.group}>
      <legend>{words.state}</legend>
      {others.length > 0 && <input type="hidden" name="state" value={others.join(",")} />}
      <label className={styles.switch}>
        <input
          type="checkbox"
          name="state"
          value="uncertain"
          checked={states.length === 0 || states.includes("uncertain")}
          onChange={(event) => change({ states: toggled(STATES, states, "uncertain", event.target.checked) })}
        />
        <span>{words.uncertain}</span>
      </label>
    </fieldset>
  );
}
