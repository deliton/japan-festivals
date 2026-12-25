import type { CSSProperties } from "react";
import type { EventImage } from "@/lib/types";
import { photoAt, photoSet } from "./sizes";

const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const OTHER = { day: "(prefers-color-scheme: dark)", night: "(prefers-color-scheme: light)" };

const FILLS = {
  screen: { sizes: "(min-width: 60rem) 100vw, 26.5rem", least: 1280, most: 1920 },
  half: { sizes: "(min-width: 60rem) 55vw, 100vw", least: 640, most: 1280 },
} as const;

export type Pictured = Pick<EventImage, "url" | "width" | "height">;

interface Props {
  image: Pictured;
  focus: { wide: string; tall: string };
  fills: keyof typeof FILLS;
  alt?: string | undefined;
  only?: keyof typeof OTHER | undefined;
  first?: boolean | undefined;
  onLoad?: (() => void) | undefined;
}

const markLoaded = (onLoad: () => void) => (element: HTMLImageElement | null) => {
  if (element?.complete) onLoad();
};

export function Photo({ image, focus, fills, alt = "", only, first = false, onLoad }: Props) {
  const { sizes, least, most } = FILLS[fills];
  return (
    <picture style={{ "--wide": focus.wide, "--tall": focus.tall } as CSSProperties}>
      {only && <source media={OTHER[only]} srcSet={BLANK} />}
      <img
        src={photoAt(image.url, 1280)}
        srcSet={photoSet(image, least, most)}
        sizes={sizes}
        width={image.width}
        height={image.height}
        alt={alt}
        decoding="async"
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        ref={onLoad && markLoaded(onLoad)}
        onLoad={onLoad}
        onError={onLoad}
      />
    </picture>
  );
}
