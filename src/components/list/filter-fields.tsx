"use client";

import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { STATES, TYPES } from "@/lib/types";
import { PlatinumMark } from "../event/platinum";
import { TypeIcon } from "../event/type-icon";
import { type ListAddress, SCALES } from "./address";
import { Choice, Group, toggled } from "./choice";
import { LIST } from "./copy";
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

export function ScaleField({ lang, draft, change }: FieldProps) {
  const words = LIST[lang];
  const { scales, platinum } = draft.address;
  return (
    <Group title={words.scale}>
      {SCALES.map((scale) => (
        <Choice
          key={scale}
          name="scale"
          value={scale}
          checked={scales.length === 0 || scales.includes(scale)}
          onChange={(on) => change({ scales: toggled(SCALES, scales, scale, on) })}
        >
          {words.scales[scale]}
        </Choice>
      ))}
      <Choice name="platinum" value="1" checked={platinum} onChange={(on) => change({ platinum: on })}>
        <PlatinumMark />
        {words.platinumOnly}
      </Choice>
    </Group>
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
          role="switch"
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
