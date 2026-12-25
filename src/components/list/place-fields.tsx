"use client";

import type { CoveredPrefecture } from "@/app/_data/list";
import type { Lang } from "@/lib/dates";
import { PLACES } from "../places/copy";
import { nearParameter, useOrigins } from "../places/store";
import { Icon } from "../ui/icon";
import { RADII } from "./address";
import { Choice, Group } from "./choice";
import { LIST } from "./copy";
import type { FieldProps } from "./filter-fields";
import styles from "./filters.module.css";
import { originsOf } from "./origins";

const SLOTS = [0, 1, 2] as const;

function useChoices(lang: Lang, near: readonly string[]) {
  const places = useOrigins();
  const saved = places.map((place) => nearParameter([place]));
  const points = [...new Set([...near, ...saved.filter(Boolean)])].slice(0, SLOTS.length);
  const origins = originsOf(points, places, lang);
  return points
    .map((point, index) => ({ point, name: origins[index]?.name ?? "", slot: origins[index]?.slot ?? index }))
    .toSorted((a, b) => a.slot - b.slot);
}

function Places({ lang, draft, change, address }: FieldProps & { address: { near: readonly string[] } }) {
  const { near } = draft.address;
  const choices = useChoices(lang, [...new Set([...address.near, ...near])]);
  const chosen = (point: string, on: boolean) =>
    choices.map((choice) => choice.point).filter((item) => (item === point ? on : near.includes(item)));
  return SLOTS.map((slot) => {
    const choice = choices[slot];
    if (choice) {
      return (
        <Choice
          key={slot}
          name="near"
          value={choice.point}
          checked={near.includes(choice.point)}
          onChange={(on) => change({ near: chosen(choice.point, on) })}
        >
          {choice.name}
        </Choice>
      );
    }
    return (
      <button key={slot} type="button" popoverTarget="places" className={styles.setPlace}>
        <Icon name="plus" size={18} />
        {LIST[lang].setPlace(PLACES[lang].slots[slot])}
      </button>
    );
  });
}

function Radius({ lang, draft, change }: FieldProps) {
  const words = LIST[lang];
  const { near, radius } = draft.address;
  const options = [...new Set([...RADII, ...(radius ? [radius] : [])])].toSorted((a, b) => a - b);
  return (
    <label className={styles.select}>
      {words.radius}
      <select
        name="radius_km"
        value={radius ?? ""}
        disabled={near.length === 0}
        onChange={(event) => change({ radius: Number(event.target.value) || undefined })}
      >
        <option value="">{words.anyDistance}</option>
        {options.map((km) => (
          <option key={km} value={km}>
            {words.within(km)}
          </option>
        ))}
      </select>
    </label>
  );
}

function AreaSelect({ lang, draft, change, areas }: FieldProps & { areas: readonly CoveredPrefecture[] }) {
  const words = LIST[lang];
  const { prefecture, city } = draft.address;
  const code = city ?? prefecture ?? "";
  const known = !code || areas.some((area) => area.code === code || area.cities.some((item) => item.code === code));
  const nameOf = (area: { name_ja: string; name_en: string }) => (lang === "ja" ? area.name_ja : area.name_en);
  const choose = (value: string) =>
    change({ prefecture: value.slice(0, 2) || undefined, city: value.length === 5 ? value : undefined });
  return (
    <label className={styles.select}>
      {words.area}
      <select name="city" value={code} onChange={(event) => choose(event.target.value)}>
        <option value="">{words.everywhere}</option>
        {!known && <option value={code}>{words.uncovered}</option>}
        {areas.map((area) => (
          <optgroup key={area.code} label={nameOf(area)}>
            <option value={area.code}>{words.whole(nameOf(area))}</option>
            {area.cities.map((item) => (
              <option key={item.code} value={item.code}>
                {nameOf(item)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

interface Props extends FieldProps {
  address: { near: readonly string[] };
  areas: readonly CoveredPrefecture[];
}

export function PlaceField({ address, areas, ...field }: Props) {
  return (
    <Group title={LIST[field.lang].where}>
      <Places {...field} address={address} />
      <div className={styles.selects}>
        <Radius {...field} />
        <AreaSelect {...field} areas={areas} />
      </div>
    </Group>
  );
}
