"use client";

import { useRouter } from "next/navigation";
import { type SubmitEvent, useRef, useState, useTransition } from "react";
import type { CoveredPrefecture } from "@/app/_data/list";
import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import ui from "../ui/ui.module.css";
import { hrefOf, type ListAddress, queryOf, sortOf } from "./address";
import { LIST } from "./copy";
import { type FieldProps, ScaleField, StateField, TypeField, WhenField } from "./filter-fields";
import styles from "./filters.module.css";
import { PlaceField } from "./place-fields";
import { SearchField } from "./search-field";
import { type Draft, isReady, useDraft } from "./use-draft";
import { useLiveCount } from "./use-live-count";
import type { When } from "./when";

interface Props {
  lang: Lang;
  address: ListAddress;
  today: string;
  total: number;
  areas: readonly CoveredPrefecture[];
}

const FORM = "list-filters";

function ShowButton({ lang, count }: { lang: Lang; count: number | null }) {
  const words = LIST[lang];
  return (
    <button type="submit" className={styles.show}>
      <span className={styles.live} aria-live="polite">
        {count === null ? words.showAny : words.show(count)}
      </span>
      <span className={styles.still}>{words.showAny}</span>
    </button>
  );
}

function useNavigation(lang: Lang, current: ListAddress) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = ({ address }: Draft) => {
    const href = hrefOf(lang, address);
    if (isReady(address) && href !== hrefOf(lang, current)) start(() => router.push(href, { scroll: false }));
  };
  return { pending, go };
}

function Head({ lang }: { lang: Lang }) {
  const words = LIST[lang];
  return (
    <div className={styles.head}>
      <h2 id="filters-title">{words.filters}</h2>
      <button
        type="button"
        popoverTarget="filters"
        popoverTargetAction="hide"
        className={ui.round}
        aria-label={words.close}
      >
        <Icon name="close" />
      </button>
    </div>
  );
}

function Fields({ address, today, areas, ...field }: FieldProps & Pick<Props, "address" | "today" | "areas">) {
  const { address: wanted } = field.draft;
  return (
    <>
      <TypeField {...field} />
      <WhenField {...field} today={today} />
      <PlaceField {...field} address={address} areas={areas} />
      <ScaleField {...field} />
      <StateField {...field} />
      <input type="hidden" name="sort" value={sortOf(wanted)} />
      {!wanted.undated && <input type="hidden" name="undated" value="0" />}
    </>
  );
}

export function Filters({ lang, address, today, total, areas }: Props) {
  const sheet = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const { draft, edit, isChanged } = useDraft(lang, address, today);
  const { pending, go } = useNavigation(lang, address);
  const count = useLiveCount(lang, open && isChanged ? queryOf(draft.address) : null, total);
  const change = (patch: Partial<ListAddress>, when?: When) => {
    const next = edit(patch, when);
    if (!open) go(next);
  };
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    sheet.current?.hidePopover();
    go(draft);
  };
  return (
    <div>
      <SearchField
        lang={lang}
        form={FORM}
        value={draft.address.q}
        change={edit}
        clear={() => change({ q: undefined })}
      />
      <aside
        ref={sheet}
        id="filters"
        popover="auto"
        aria-labelledby="filters-title"
        className={styles.sheet}
        onToggle={(event) => setOpen(event.newState === "open")}
      >
        <Head lang={lang} />
        <form id={FORM} action={`/${lang}/list`} onSubmit={submit}>
          <Fields lang={lang} draft={draft} change={change} address={address} today={today} areas={areas} />
          <ShowButton lang={lang} count={count} />
        </form>
      </aside>
      <span hidden data-pending={pending} />
    </div>
  );
}
