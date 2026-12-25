import type { FormEventName, FormPhoto } from "@/components/forms/form-page";
import { photoText } from "@/components/event-page/photos";
import type { Lang } from "@/lib/dates";
import { eventPath } from "@/lib/site";
import { eventName } from "@/lib/text";
import { loadEvent } from "./event-page";

type Parameter = string | string[] | undefined;

const detailOf = (id: Parameter) => (typeof id === "string" ? loadEvent(id) : null);

export function formEvent(id: Parameter, lang: Lang): FormEventName | null {
  const event = detailOf(id)?.event;
  return event ? { id: event.id, name: eventName(event, lang), path: eventPath(event, lang) } : null;
}

export function formPhoto(event: Parameter, photo: Parameter, lang: Lang): FormPhoto | null {
  const detail = detailOf(event);
  const image = detail?.images.find(({ id }) => String(id) === photo);
  return detail && image
    ? { id: image.id, url: image.url, name: photoText(image, detail.event, lang), credit: image.credit_line }
    : null;
}
