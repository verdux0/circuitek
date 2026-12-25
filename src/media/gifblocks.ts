/**
 * Counts the frames (image descriptors) of a GIF by walking its blocks, without decoding it.
 * Stops as soon as it has found `max`. The caller has checked the signature.
 */
export function countGifFrames(bytes: Uint8Array, max: number): number {
  /** Size of the colour table a flags byte announces (0 when there is none). */
  const tableSize = (flags: number): number => (flags & 0x80 ? 3 * (1 << ((flags & 7) + 1)) : 0);
  let p = 13 + tableSize(bytes[10]);
  let frames = 0;
  const skipSubBlocks = (): void => {
    while (p < bytes.length && bytes[p] !== 0) p += bytes[p] + 1;
    p++;
  };
  while (p < bytes.length) {
    const block = bytes[p];
    if (block === 0x21) {
      p += 2; // extension: introducer + label
      skipSubBlocks();
    } else if (block === 0x2c) {
      if (++frames >= max) break;
      p += 10 + tableSize(bytes[p + 9]) + 1; // descriptor, local colours, LZW min code size
      skipSubBlocks();
    } else break; // trailer (0x3b) or garbage
  }
  return frames;
}
