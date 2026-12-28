import type { ImageResponse } from "next/og";
import type { Lang } from "@/lib/dates";
import { eventName, STATE_LABEL } from "@/lib/text";
import type { EventSummary, Rank, State } from "@/lib/types";
import { motifOf } from "../art/motifs";
import { schemeOf } from "../event/cover";
import { TypeIcon } from "../event/type-icon";
import { EVENT_PAGE } from "../event-page/copy";
import { plainWhen } from "../event-page/dates";
import { rankName } from "../rank/copy";
import { Medal } from "../rank/medal";
import { METAL } from "../rank/metals";
import { Icon } from "../ui/icon";
import { COVER_SIZE, Lines, shareImage } from "./card";
import { coverPicture } from "./picture";

const WARNING = "#5a3a00";
const CANCELLED = "#5b6275";

const PILL: Record<State, { color: string; border: string; background: string }> = {
  confirmed: { color: "#0b6654", border: "3px solid transparent", background: "transparent" },
  expected: { color: WARNING, border: "3px solid #8a5a00", background: "transparent" },
  uncertain: { color: WARNING, border: "3px solid #ffe8b3", background: "#ffe8b3" },
  month_only: { color: WARNING, border: "3px dashed #8a5a00", background: "transparent" },
  cancelled: { color: CANCELLED, border: `3px solid ${CANCELLED}`, background: "transparent" },
};

const TYPE_COLOR = { matsuri: "#b4320f", fireworks: "#2746c7" } as const;

function StatePill({ state, label }: { state: State; label: string }) {
  const { color, border, background } = PILL[state];
  const padding = state === "confirmed" ? "2px 0" : "2px 18px 2px 12px";
  return (
    <div
      style={{
        display: "flex",
        alignSelf: "flex-start",
        alignItems: "center",
        gap: 8,
        padding,
        borderRadius: 99,
        border,
        background,
        color,
        fontSize: 30,
      }}
    >
      <Icon name={state} size={34} weight={2} />
      {label}
    </div>
  );
}

function RankPill({ rank, lang }: { rank: Rank; lang: Lang }) {
  const { fill, line } = METAL[rank];
  return (
    <div
      style={{
        display: "flex",
        alignSelf: "flex-start",
        alignItems: "center",
        gap: 8,
        height: 54,
        padding: "0 18px 0 6px",
        borderRadius: 99,
        border: `1px solid ${line}`,
        background: fill,
        fontSize: 26,
      }}
    >
      <Medal rank={rank} size={41} />
      {rankName(rank, lang)}
    </div>
  );
}

const nameSize = (name: string): number => {
  const width = Array.from(name, (letter) => (letter > "\u00ff" ? 2 : 1)).reduce<number>((sum, size) => sum + size, 0);
  if (width > 48) return 36;
  return width > 30 ? 44 : 52;
};

export function eventShare(event: EventSummary, lang: Lang, hasOthers: boolean): Promise<ImageResponse> {
  const name = `${eventName(event, lang)} ${event.year}`;
  const when = `${plainWhen(event, lang)}${hasOthers ? EVENT_PAGE[lang].andOthers : ""}`;
  const state = STATE_LABEL[event.state][lang];
  const place = lang === "ja" ? event.city_ja : event.city_en;
  const cancelled = event.state === "cancelled" ? { textDecoration: "line-through", color: CANCELLED } : {};
  return shareImage({
    picture: coverPicture(motifOf(event), schemeOf(event), COVER_SIZE),
    label: EVENT_PAGE[lang].illustration,
    lang,
    texts: [name, when, state, place, rankName(event.tier, lang)],
    children: (
      <Lines>
        {event.tier !== 0 && <RankPill rank={event.tier} lang={lang} />}
        <div style={{ display: "flex", gap: 14, fontSize: nameSize(name), fontWeight: 900, lineHeight: 1.35 }}>
          <div style={{ display: "flex", paddingTop: 14, color: TYPE_COLOR[event.type] }}>
            <TypeIcon type={event.type} size={40} />
          </div>
          <div style={{ display: "block", width: 468, lineClamp: 3 }}>{name}</div>
        </div>
        <div style={{ display: "flex", fontSize: when.length > 24 ? 36 : 44, lineHeight: 1.3, ...cancelled }}>
          {when}
        </div>
        <StatePill state={event.state} label={state} />
        <div style={{ display: "flex", color: "#4a5369", fontSize: 30 }}>{place}</div>
      </Lines>
    ),
  });
}
