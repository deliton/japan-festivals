import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/dates";
import { TYPE_LABEL } from "@/lib/text";
import { Icon } from "../ui/icon";
import { changed, hrefOf, type ListAddress } from "./address";
import { LIST } from "./copy";
import styles from "./controls.module.css";
import { NearLink } from "./near-link";
import { Pending } from "./pending";
import { rangeOf } from "./when";

const NEARBY_KM = 30;

interface Props {
  lang: Lang;
  address: ListAddress;
  today: string;
}

function Mark({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <>
      {on && <Icon name="check" size={16} weight={2.2} />}
      {children}
    </>
  );
}

interface Quick {
  label: string;
  on: boolean;
  patch: Partial<ListAddress>;
}

function quickChoices({ lang, address, today }: Props): Record<"weekend" | "fireworks" | "platinum", Quick> {
  const words = LIST[lang];
  const weekend = rangeOf("weekend", today);
  const inWeekend = address.from === weekend.from && address.to === weekend.to;
  const inFireworks = address.type === "fireworks";
  return {
    weekend: { label: words.weekend, on: inWeekend, patch: inWeekend ? rangeOf("any", today) : weekend },
    fireworks: {
      label: TYPE_LABEL.fireworks[lang],
      on: inFireworks,
      patch: { type: inFireworks ? undefined : "fireworks" },
    },
    platinum: { label: words.platinum, on: address.platinum, patch: { platinum: !address.platinum } },
  };
}

function Chip({ lang, address, label, on, patch }: Quick & Pick<Props, "lang" | "address">) {
  return (
    <li>
      <Link
        href={hrefOf(lang, changed(address, patch))}
        className={styles.chip}
        aria-current={on ? "true" : undefined}
        scroll={false}
        prefetch={false}
      >
        <Mark on={on}>{label}</Mark>
        <Pending />
      </Link>
    </li>
  );
}

export function Chips(props: Props) {
  const { lang, address } = props;
  const words = LIST[lang];
  const isNear = address.radius !== undefined;
  const { weekend, fireworks, platinum } = quickChoices(props);
  return (
    <ul className={styles.chips} aria-label={words.quick}>
      <Chip lang={lang} address={address} {...weekend} />
      <li>
        <NearLink
          lang={lang}
          address={address}
          patch={{ radius: isNear ? undefined : NEARBY_KM }}
          current={isNear}
          className={styles.chip}
        >
          <Mark on={isNear}>{words.nearby}</Mark>
        </NearLink>
      </li>
      <Chip lang={lang} address={address} {...fireworks} />
      <Chip lang={lang} address={address} {...platinum} />
      <li className={styles.phoneOnly}>
        <button type="button" popoverTarget="filters" className={styles.edit} aria-label={words.editLabel}>
          {words.edit}
        </button>
      </li>
    </ul>
  );
}
