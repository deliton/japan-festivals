"use client";

import { type MouseEvent, type ReactNode, type RefObject, useRef, useState } from "react";
import { Icon } from "../ui/icon";
import styles from "./gallery.module.css";

export interface Slide {
  id: string;
  label: string;
  picture: ReactNode;
  small: ReactNode;
}

interface Props {
  slides: Slide[];
  label: string;
  previous: string;
  next: string;
}

function Dots({ slides, current }: { slides: Slide[]; current: number }) {
  return (
    <span className={styles.dots} aria-hidden="true">
      {slides.map(({ id }, index) => (
        <i key={id} className={index === current ? styles.here : undefined} />
      ))}
    </span>
  );
}

interface ControlsProps extends Omit<Props, "label"> {
  strip: RefObject<HTMLDivElement | null>;
  current: number;
  show: (index: number) => void;
}

function Controls({ slides, previous, next, strip, current, show }: ControlsProps) {
  const jump = (event: MouseEvent, index: number) => {
    event.preventDefault();
    show(index);
  };
  return (
    <div className={styles.controls}>
      <button type="button" className={styles.step} aria-label={previous} onClick={() => show(current - 1)}>
        <Icon name="previous" />
      </button>
      <div ref={strip} className={styles.thumbs}>
        {slides.map(({ id, label, small }, index) => (
          <a
            key={id}
            href={`#${id}`}
            aria-label={label}
            aria-current={index === current}
            onClick={(event) => jump(event, index)}
          >
            {small}
          </a>
        ))}
      </div>
      <button type="button" className={styles.step} aria-label={next} onClick={() => show(current + 1)}>
        <Icon name="next" />
      </button>
    </div>
  );
}

function useSlides(total: number) {
  const track = useRef<HTMLUListElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const follow = (list: HTMLElement) => {
    const index = Math.round(list.scrollLeft / list.clientWidth);
    if (index === current) return;
    setCurrent(index);
    const small = strip.current?.children.item(index);
    if (small instanceof HTMLElement) strip.current?.scrollTo({ left: small.offsetLeft - small.offsetWidth });
  };
  const show = (index: number) => {
    const to = (index + total) % total;
    track.current?.scrollTo({ left: to * track.current.clientWidth });
  };
  return { track, strip, current, follow, show };
}

export function Carousel({ slides, label, previous, next }: Props) {
  const { track, strip, current, follow, show } = useSlides(slides.length);
  return (
    <div role="group" aria-roledescription="carousel" aria-label={label} className={styles.carousel}>
      <div className={styles.view}>
        <ul
          ref={track}
          className={styles.track}
          tabIndex={0}
          aria-label={label}
          onScroll={({ currentTarget }) => follow(currentTarget)}
        >
          {slides.map(({ id, picture }) => (
            <li key={id} id={id}>
              {picture}
            </li>
          ))}
        </ul>
        <Dots slides={slides} current={current} />
      </div>
      <Controls slides={slides} previous={previous} next={next} strip={strip} current={current} show={show} />
      <span className={styles.live} aria-live="polite">
        {slides[current]?.label}
      </span>
    </div>
  );
}
