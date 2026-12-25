"use client";

import { Fragment } from "react";
import type { Lang } from "@/lib/dates";
import { distanceKm } from "@/lib/geo";
import { STATE_LABEL } from "@/lib/text";
import { kmText } from "../event/distance";
import { StateBadge } from "../event/state-badge";
import { BigDate } from "../landing/big-date";
import { Photo } from "../landing/photo";
import { isInJapan, type Origin, useOrigins } from "../places/store";
import { Icon } from "../ui/icon";
import { HOME } from "./copy";
import type { Slide } from "./slides";
import styles from "./stage.module.css";
import { useTurns } from "./use-turns";

interface Props {
  lang: Lang;
  theme: "day" | "night";
  slides: readonly Slide[];
  start: number;
}

function nearest({ at }: Slide, origins: readonly Origin[]): number | null {
  const all = at ? origins.filter(isInJapan).map((origin) => distanceKm(origin, at)) : [];
  return all.length > 0 ? Math.min(...all) : null;
}

type Turning = ReturnType<typeof useTurns>;

function Now({ slide, lang, hold }: { slide: Slide; lang: Lang; hold: Turning["hold"] }) {
  const km = nearest(slide, useOrigins());
  return (
    <a href={slide.href} className={styles.now} {...hold}>
      <Fragment key={slide.key}>
        <span className={styles.kick}>{slide.kick}</span>
        <BigDate parts={slide.parts} />
        <strong>{slide.title}</strong>
        <span className={styles.when}>{slide.when}</span>
        <span className={styles.where}>
          {slide.city}
          {km !== null && ` · ${kmText(km, lang)}`}
          <StateBadge state={slide.state} lang={lang} />
        </span>
      </Fragment>
    </a>
  );
}

function Pause({ playing, onClick, lang }: { playing: boolean; onClick: () => void; lang: Lang }) {
  const words = HOME[lang];
  return (
    <button type="button" className={styles.pause} onClick={onClick} aria-label={playing ? words.pause : words.play}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d={playing ? "M3 2h3.5v12H3zM9.500 2H13v12H9.500z" : "M4 2l10 6-10 6z"} />
      </svg>
    </button>
  );
}

interface RailProps {
  lang: Lang;
  slides: readonly Slide[];
  turns: Turning;
}

function Rail({ lang, slides, turns: { active, playing, waiting, choose, toggle, hold } }: RailProps) {
  if (slides.length < 2) return null;
  return (
    <div className={styles.rail} {...hold}>
      <ol data-playing={waiting} aria-label={HOME[lang].choose}>
        {slides.map(({ key, parts, title, when, state }, index) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => choose(index)}
              aria-current={index === active || undefined}
              aria-label={[title, when, STATE_LABEL[state][lang]].join(lang === "ja" ? "、" : ", ")}
            >
              <span className={styles.short}>
                <BigDate parts={parts} />
                <Icon name={state} size={16} weight={2} />
              </span>
              <span>{title}</span>
            </button>
          </li>
        ))}
      </ol>
      <Pause playing={playing} onClick={toggle} lang={lang} />
    </div>
  );
}

export function Stage({ lang, theme, slides, start }: Props) {
  const turns = useTurns({ count: slides.length, start });
  const slide = slides[turns.active];
  if (!slide) return null;
  return (
    <div className={`${styles.stage} ${styles[theme]}`}>
      <div className={styles.photos}>
        {slides.map(({ key, image, focus }, index) =>
          turns.isMounted(index) ? (
            <div key={key} className={styles.photo} data-active={index === turns.active}>
              <Photo
                image={image}
                focus={focus}
                fills="screen"
                only={theme}
                first={index === start}
                onLoad={() => turns.loaded(index)}
              />
            </div>
          ) : null,
        )}
      </div>
      <Now slide={slide} lang={lang} hold={turns.hold} />
      <Rail lang={lang} slides={slides} turns={turns} />
      <p key={slide.key} className={styles.credit}>
        {slide.credit}
      </p>
    </div>
  );
}
