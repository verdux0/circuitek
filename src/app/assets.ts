/** Owner of the pixels and bytes behind the layers, by bitmap key (`layer.src`). */
import { clampSize, newId, type BitmapSource } from '../doc';
import { MAX_MEGAPIXELS } from '../engine';
import { toast } from '../ui/toast';

const PROXY_MAX = 1600;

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

  /** Limits a decoded bitmap to what the GPU takes and registers it (full + proxy) under `key`. */
  async register(key: string, bmp: ImageBitmap, name: string): Promise<[number, number]> {
    const [w, h] = this.clampSize(bmp.width, bmp.height);
    if (w !== bmp.width || h !== bmp.height) toast(`«${name}» reducida de ${bmp.width}×${bmp.height} a ${w}×${h} (límite de la GPU)`);
    const full = w === bmp.width && h === bmp.height ? bmp : await createImageBitmap(bmp, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    const k = Math.min(1, PROXY_MAX / Math.max(w, h));
    const proxy = k < 1 ? await createImageBitmap(full, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'high' }) : full;
    this.bitmaps.set(key, { full, proxy, proxyW: proxy.width });
    return [w, h];
  }
  /** Registers a bitmap under a new key; without a `file` its bytes are encoded when they are needed. */
  async add(bmp: ImageBitmap, name: string, file?: Blob): Promise<{ key: string; w: number; h: number }> {
    const key = newId('B');
    const [w, h] = await this.register(key, bmp, name);
    this.sources.set(key, file ?? (() => bitmapToPng(this.bitmaps.get(key)!.full as ImageBitmap)));
    return { key, w, h };
  }
}
