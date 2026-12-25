export const MAX_PHOTOS = 5;
export const MAX_MEGABYTES = 10;
export const ACCEPTED = "image/jpeg,image/png,image/webp,image/heic,image/heif";

type FileFacts = Pick<File, "name" | "size" | "type" | "lastModified">;

export type PhotoProblem = { kind: "large" | "type"; number: number } | { kind: "many" };

export const photoKey = ({ name, size, lastModified }: FileFacts) => `${name}/${size}/${lastModified}`;

export function isPhoto({ name, type }: Pick<FileFacts, "name" | "type">): boolean {
  return type ? ACCEPTED.split(",").includes(type) : /\.(heic|heif)$/i.test(name);
}

export function addPhotos<Photo extends FileFacts>(
  held: readonly Photo[],
  picked: readonly Photo[],
): { photos: Photo[]; dropped: boolean } {
  const every = [...new Map([...held, ...picked].map((photo) => [photoKey(photo), photo])).values()];
  return { photos: every.slice(0, MAX_PHOTOS), dropped: every.length > MAX_PHOTOS };
}

export function findProblem(photos: readonly FileFacts[]): PhotoProblem | null {
  const wrongType = photos.findIndex((photo) => !isPhoto(photo));
  if (wrongType >= 0) return { kind: "type", number: wrongType + 1 };
  const large = photos.findIndex((photo) => photo.size > MAX_MEGABYTES * 1024 * 1024);
  return large >= 0 ? { kind: "large", number: large + 1 } : null;
}
