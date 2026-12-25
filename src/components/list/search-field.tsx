"use client";

import { useEffect, useRef } from "react";
import type { Lang } from "@/lib/dates";
import { Icon } from "../ui/icon";
import box from "../ui/search.module.css";
import ui from "../ui/ui.module.css";
import type { ListAddress } from "./address";
import { LIST } from "./copy";
import styles from "./filters.module.css";

interface Props {
  lang: Lang;
  form: string;
  value: string | undefined;
  change: (patch: Partial<ListAddress>) => void;
  clear: () => void;
}

export function SearchField({ lang, form, value = "", change, clear }: Props) {
  const words = LIST[lang];
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const arrive = () => {
      if (window.location.hash === "#search") input.current?.focus();
    };
    arrive();
    window.addEventListener("hashchange", arrive);
    return () => window.removeEventListener("hashchange", arrive);
  }, []);
  return (
    <div role="search" className={styles.search}>
      <label className={box.box}>
        <Icon name="search" size={18} />
        <input
          ref={input}
          id="search"
          form={form}
          type="search"
          name="q"
          maxLength={100}
          aria-label={words.search}
          placeholder={words.searchHint}
          autoComplete="off"
          enterKeyHint="search"
          value={value}
          onChange={(event) => (event.target.value ? change({ q: event.target.value }) : clear())}
        />
      </label>
      <button type="submit" form={form} className={ui.secondary}>
        {words.go}
      </button>
    </div>
  );
}
