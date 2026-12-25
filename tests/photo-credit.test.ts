import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { loadEvent } from "@/app/_data/event-page";
import { EventRows } from "@/components/calendar/event-rows";
import { EventCard } from "@/components/event/event-card";
import { Gallery } from "@/components/event-page/gallery";
import { FormPage } from "@/components/forms/form-page";
import { mapEvent } from "@/components/map/points";
import { Summary } from "@/components/map/summary";
import { must } from "@/lib/must";

const CREDIT = "写真提供：岸和田市";
const TODAY = "2027-01-01";
const detail = must(loadEvent("1205"));
const shown = detail.event;
const photo = { id: 1, url: "https://example.jp/1.jpg", name: "だんじり" };

const placesFor = (credit: string | null): ReactElement[] => {
  const event = { ...shown, image_credit: credit };
  return [
    createElement(EventCard, { event, lang: "ja", today: TODAY }),
    createElement(EventRows, { events: [event], lang: "ja", rest: 0, moreHref: "/" }),
    createElement(Summary, { event: mapEvent(event, "ja", TODAY), lang: "ja", nearest: null }),
    createElement(Gallery, {
      detail: { ...detail, images: detail.images.map((image) => ({ ...image, credit_line: credit })) },
      lang: "ja",
    }),
    createElement(FormPage, { lang: "ja", kind: "report", event: null, photo: { ...photo, credit }, form: null }),
  ];
};

test.each([0, 1, 2, 3, 4])("a photo that must carry its credit has it wherever it is shown, place %i", (index) => {
  expect(renderToStaticMarkup(must(placesFor(CREDIT)[index]))).toContain(CREDIT);
  expect(renderToStaticMarkup(must(placesFor(null)[index]))).not.toContain("写真提供");
});
