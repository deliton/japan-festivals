interface Picture {
  side: number;
  png: Buffer;
}

const HEADER = 6;
const ENTRY = 16;

function entry({ side, png }: Picture, offset: number): Buffer {
  const bytes = Buffer.alloc(ENTRY);
  bytes.writeUInt8(side, 0);
  bytes.writeUInt8(side, 1);
  bytes.writeUInt16LE(1, 4);
  bytes.writeUInt16LE(32, 6);
  bytes.writeUInt32LE(png.length, 8);
  bytes.writeUInt32LE(offset, 12);
  return bytes;
}

export function icoOf(pictures: readonly Picture[]): Buffer {
  const header = Buffer.alloc(HEADER);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pictures.length, 4);
  const start = HEADER + ENTRY * pictures.length;
  const entries = pictures.map((picture, index) =>
    entry(picture, start + pictures.slice(0, index).reduce((sum, { png }) => sum + png.length, 0)),
  );
  return Buffer.concat([header, ...entries, ...pictures.map(({ png }) => png)]);
}
