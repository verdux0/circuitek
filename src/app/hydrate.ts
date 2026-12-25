/** Stored document → usable document: loads the bitmaps, players and fonts its layers need. */
import type { DocState, Layer } from '../doc';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { FontManager } from './fontmanager';
import type { Playback } from './playback';
import type { TextLayers } from './textlayers';

type BlobLookup = (key: string) => Promise<Blob | undefined> | Blob | undefined;

export class Hydrator {
  constructor(
    private readonly assets: Assets,
    private readonly playback: Playback,
    private readonly fonts: FontManager,
    private readonly text: TextLayers,
  ) {}

  /**
   * Image layers whose bytes are gone are dropped (and counted in `missing`) instead of
   * breaking the whole document.
   */
  async hydrate(d: DocState, blobFor: BlobLookup): Promise<{ doc: DocState; missing: number }> {
    const out: Layer[] = [];
    for (const l of d.layers) if (await this.loadLayer(l, blobFor)) out.push(l);
    const missing = d.layers.length - out.length;
    d.layers = out;
    if (d.active !== null && !out.some((l) => l.id === d.active)) d.active = out[out.length - 1]?.id ?? null;
    return { doc: d, missing };
  }

  /** Whether the layer can be shown. */
  private async loadLayer(l: Layer, blobFor: BlobLookup): Promise<boolean> {
    if (l.text) {
      await this.fonts.load(l.text, l.id);
      this.text.refresh(l);
      return true;
    }
    if (l.media && !this.playback.players.has(l.src)) return this.loadMedia(l, l.media.kind, blobFor);
    return this.loadImage(l, blobFor);
  }
  /** Video / GIF: the stored file reopens through an object URL (never read whole). */
  private async loadMedia(l: Layer, kind: 'video' | 'gif', blobFor: BlobLookup): Promise<boolean> {
    const b = await blobFor(l.src);
    if (!b) return false;
    try {
      const p = await this.playback.open(b, kind);
      this.playback.players.set(l.src, p);
      if (!this.assets.bitmaps.has(l.src)) await this.assets.register(l.src, await createImageBitmap(p.poster), l.name);
      this.assets.setFile(l.src, b);
      return true;
    } catch (err) {
      toast(`No se pudo reabrir «${l.name}»: ${(err as Error).message}`);
      return false;
    }
  }
  private async loadImage(l: Layer, blobFor: BlobLookup): Promise<boolean> {
    const loaded = this.assets.bitmaps.has(l.src);
    if (loaded && this.assets.source(l.src)) return true;
    const b = await blobFor(l.src);
    if (!b) return loaded;
    try {
      if (!loaded) await this.assets.register(l.src, await createImageBitmap(b, { imageOrientation: 'from-image' }), l.name);
      this.assets.setFile(l.src, b);
      return true;
    } catch {
      return false;
    }
  }
}
