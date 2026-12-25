const WIKIMEDIA = /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/.+\/)\d+px-([^/]+)$/;

export type ThumbWidth = 330 | 500 | 960;

export const thumb = (url: string, width: ThumbWidth): string => url.replace(WIKIMEDIA, `$1${width}px-$2`);
