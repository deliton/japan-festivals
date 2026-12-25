import { shown } from "@/app/_data/landing";
import { Photo } from "./photo";
import { type ShotName, SHOTS } from "./shots";

export interface Pair {
  day: ShotName;
  night: ShotName;
}

interface Props extends Pair {
  today: string;
  fills: "screen" | "half";
  first?: boolean | undefined;
}

export function DayNight({ day, night, today, fills, first }: Props) {
  const theme = (name: ShotName) => (name === day ? "day" : "night");
  return shown([...new Set([day, night])], today).map(({ name, image }) => (
    <Photo
      key={name}
      image={image}
      focus={SHOTS[name]}
      fills={fills}
      only={day === night ? undefined : theme(name)}
      first={first}
    />
  ));
}
