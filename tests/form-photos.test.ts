import { expect, test } from "vitest";
import { loadEvent } from "@/app/_data/event-page";
import { formEvent, formPhoto } from "@/app/_data/form-event";
import { addPhotos, findProblem, isPhoto, MAX_MEGABYTES, MAX_PHOTOS } from "@/components/forms/photos";

const photo = (name: string, size = 1000, type = "image/jpeg") => ({ name, size, type, lastModified: 1 });

test("choosing the same photo twice keeps one, and a sixth photo is dropped", () => {
  expect(addPhotos([photo("a.jpg")], [photo("a.jpg"), photo("b.jpg")])).toEqual({
    photos: [photo("a.jpg"), photo("b.jpg")],
    dropped: false,
  });
  const many = Array.from({ length: MAX_PHOTOS + 1 }, (_, index) => photo(`${index}.jpg`));
  expect(addPhotos([], many)).toEqual({ photos: many.slice(0, MAX_PHOTOS), dropped: true });
});

test("a photo over the limit is named by its place in the row", () => {
  const limit = MAX_MEGABYTES * 1024 * 1024;
  expect(findProblem([photo("a.jpg", limit)])).toBeNull();
  expect(findProblem([photo("a.jpg"), photo("b.jpg", limit + 1)])).toEqual({ kind: "large", number: 2 });
});

test("a file that is not a photo is refused, and HEIC without a type is accepted", () => {
  expect(findProblem([photo("a.pdf", 10, "application/pdf")])).toEqual({ kind: "type", number: 1 });
  expect(isPhoto({ name: "IMG_1.HEIC", type: "" })).toBe(true);
  expect(isPhoto({ name: "drawing.svg", type: "image/svg+xml" })).toBe(false);
});

test("a report names the photo it is about, only if that photo belongs to the event", () => {
  const shown = loadEvent("1205")?.images[0];
  if (!shown) throw new Error("No photo");
  expect(formEvent("1205", "ja")).toMatchObject({ id: 1205 });
  expect(formPhoto("1205", String(shown.id), "ja")).toEqual({
    id: shown.id,
    url: shown.url,
    name: "神社の写真：海神社",
    credit: shown.credit_line,
  });
  expect(formPhoto("1212", String(shown.id), "ja")).toBeNull();
  expect(formPhoto("1205", undefined, "ja")).toBeNull();
  expect(formPhoto(undefined, String(shown.id), "ja")).toBeNull();
});
