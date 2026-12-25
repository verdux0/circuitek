/// <reference lib="webworker" />
/**
 * GIF encoder worker: palette quantization (gifenc, PnnQuant), dithering (dither.ts) and LZW
 * (gifenc). Every request but `start` gets one answer, in order. Dithering keeps no state, so
 * any number of workers can share it; one single worker writes the file, frame by frame, and
 * the bytes go back as chunks right away, so neither the frames nor the whole file pile up here.
 */
import { GIFEncoder, quantize, type Palette } from 'gifenc';
import { ditherToIndex } from './dither';
import type { Dither } from './settings';

/** What every frame of a file shares. transparent: the palette's last entry is the transparent index (alpha < 128). */
export interface GifFormat {
  w: number;
  h: number;
  palette: Palette;
  dither: Dither;
  transparent: boolean;
  repeat: number;
}
export type GifRequest =
  | { type: 'palette'; samples: ArrayBuffer; colors: number; transparent: boolean }
  | { type: 'dither'; rgba: ArrayBuffer; format: GifFormat }
  | { type: 'start'; format: GifFormat }
  | { type: 'frame'; index: ArrayBuffer; delayCs: number }
  | { type: 'finish' };
export interface GifResponses {
  palette: { palette: Palette };
  dither: { index: ArrayBuffer };
  frame: { bytes: ArrayBuffer };
  finish: { bytes: ArrayBuffer };
}
export type GifReply = GifResponses[keyof GifResponses] | { error: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let enc: ReturnType<typeof GIFEncoder> | null = null;
let format: GifFormat | null = null;
let frames = 0;

const transparentIndex = (f: GifFormat): number => (f.transparent ? f.palette.length - 1 : -1);

function makePalette({ samples, colors, transparent }: Extract<GifRequest, { type: 'palette' }>): Palette {
  // Transparent GIF: one entry is reserved (last) for the transparent pixels.
  const n = transparent ? Math.max(2, colors - 1) : colors;
  const palette = samples.byteLength ? quantize(new Uint8Array(samples), n, { format: 'rgb565' }) : [[0, 0, 0]];
  if (transparent) palette.push([0, 0, 0]);
  return palette;
}
function writeFrame(index: Uint8Array, delayCs: number): void {
  if (!enc || !format) throw new Error('GIF: frame before start');
  const { w, h, palette, repeat } = format;
  // gifenc takes ms and stores centiseconds: pass cs × 10 so nothing is rounded twice.
  // Global palette only (written with the first frame): colors never jump between frames.
  // Transparent: every frame is cleared before the next (dispose 2), so nothing shows through.
  const alpha = format.transparent ? { transparent: true, transparentIndex: transparentIndex(format), dispose: 2 } : {};
  enc.writeFrame(index, w, h, { ...(frames === 0 ? { first: true, palette, repeat } : {}), delay: delayCs * 10, ...alpha });
  frames++;
}
/** Sends the bytes written since the last time. */
function sendBytes(): void {
  if (!enc) throw new Error('GIF: finish before start');
  const bytes = enc.bytes().slice().buffer as ArrayBuffer;
  enc.reset();
  ctx.postMessage({ bytes } satisfies GifReply, [bytes]);
}

ctx.onmessage = (e: MessageEvent<GifRequest>) => {
  const m = e.data;
  try {
    if (m.type === 'palette') ctx.postMessage({ palette: makePalette(m) } satisfies GifReply);
    else if (m.type === 'dither') {
      const { w, h, palette, dither } = m.format;
      const index = ditherToIndex(new Uint8Array(m.rgba), w, h, palette, dither, transparentIndex(m.format)).buffer as ArrayBuffer;
      ctx.postMessage({ index } satisfies GifReply, [index]);
    } else if (m.type === 'start') {
      format = m.format;
      frames = 0;
      enc = GIFEncoder({ auto: false, initialCapacity: 1 << 20 });
      enc.writeHeader();
    } else if (m.type === 'frame') {
      writeFrame(new Uint8Array(m.index), m.delayCs);
      sendBytes();
    } else {
      enc?.finish();
      sendBytes();
      enc = null;
    }
  } catch (err) {
    ctx.postMessage({ error: (err as Error).message } satisfies GifReply);
  }
};
