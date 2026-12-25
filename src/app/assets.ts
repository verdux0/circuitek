/** Owner of the pixels and bytes behind the layers, by bitmap key (`layer.src`). */
import { clampSize, newId, type BitmapSource } from '../doc';
import { MAX_MEGAPIXELS } from '../engine';
import { toast } from '../ui/toast';

const PROXY_MAX = 1600;
/** Images decoded at the same time, at most: each one can take tens of MB. */
export const MAX_DECODING = 4;

/** A decoded image within the GPU's limits, with its proxy, and the size it came with. */
export interface FittedBitmap {
  source: BitmapSource;
  w: number;
  h: number;
  from: [number, number];
}

async function bitmapToPng(b: ImageBitmap): Promise<Blob> {
  const c = new OffscreenCanvas(b.width, b.height);
  c.getContext('2d')!.drawImage(b, 0, 0);
  return c.convertToBlob({ type: 'image/png' });
}

export class Assets {
  readonly bitmaps = new Map<string, BitmapSource>();
  /** Bytes of each bitmap for the session store: the original file, or a PNG encoded on demand. */
  private readonly sources = new Map<string, Blob | (() => Promise<Blob>)>();

  /** `gpuLimit`: largest texture side the GPU takes. */
  constructor(private readonly gpuLimit: () => number) {}

  get maxSize(): number {
    return this.gpuLimit();
  }
  /** Largest allowed document size with the same aspect ratio. */
  readonly clampSize = (w: number, h: number): [number, number] => clampSize(w, h, this.maxSize, MAX_MEGAPIXELS);

  /** What to store for a bitmap: its file, or how to make one. */
  readonly source = (key: string): Blob | (() => Promise<Blob>) | undefined => this.sources.get(key);
  /** The original file of a bitmap, when there is one. */
  readonly file = (key: string): Blob | undefined => {
    const b = this.sources.get(key);
    return b instanceof Blob ? b : undefined;
  };
  setFile(key: string, file: Blob): void {
    this.sources.set(key, file);
  }

  remove(key: string): void {
    this.bitmaps.delete(key);
    this.sources.delete(key);
  }

  /** Decodes an image file, ready to register. Changes nothing, so several can go at once. */
  async decode(file: Blob): Promise<FittedBitmap> {
    return this.fit(await createImageBitmap(file, { imageOrientation: 'from-image' }));
  }
  /** Limits a decoded bitmap to what the GPU takes and makes its proxy. */
  async fit(bmp: ImageBitmap): Promise<FittedBitmap> {
    const [w, h] = this.clampSize(bmp.width, bmp.height);
    const full = w === bmp.width && h === bmp.height ? bmp : await createImageBitmap(bmp, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    const k = Math.min(1, PROXY_MAX / Math.max(w, h));
    const proxy = k < 1 ? await createImageBitmap(full, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' }) : full;
    return { source: { full, proxy, proxyW: proxy.width }, w, h, from: [bmp.width, bmp.height] };
  }

  /** Registers a bitmap (full + proxy) under `key`. */
  register(key: string, { source, w, h, from }: FittedBitmap, name: string): void {
    if (w !== from[0] || h !== from[1]) toast(`«${name}» reducida de ${from[0]}×${from[1]} a ${w}×${h} (límite de la GPU)`);
    this.bitmaps.set(key, source);
  }
  /** Registers a bitmap under a new key; without a `file` its bytes are encoded when they are needed. */
  add(bmp: FittedBitmap, name: string, file?: Blob): string {
    const key = newId('B');
    this.register(key, bmp, name);
    this.sources.set(key, file ?? (() => bitmapToPng(this.bitmaps.get(key)!.full as ImageBitmap)));
    return key;
  }
}
