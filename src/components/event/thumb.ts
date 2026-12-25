const WIKIMEDIA = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/)\d+px-([^/]+)$/;

const COPY = /^(\/photos\/\d{2}\/\d+)-1280\.webp$/;

export type ThumbWidth = 330 | 500 | 640 | 960;

export const isCopy = (url: string): boolean => COPY.test(url);

export const thumb = (url: string, width: ThumbWidth): string =>
  width > 640
    ? url.replace(WIKIMEDIA, `$1${width}px-$2`)
    : url.replace(COPY, "$1-640.webp").replace(WIKIMEDIA, `$1${width}px-$2`);
