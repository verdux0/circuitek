/** Stored document → usable document: loads the bitmaps, players and fonts its layers need. */
import { inOrder } from '../async';
import type { DocState, Layer } from '../doc';
import { toast } from '../ui/toast';
import { MAX_DECODING, type Assets, type FittedBitmap } from './assets';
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
    // Images are decoded a few at a time; the layers are loaded one by one, in order.
    const seen = new Set<string>();
    const ahead = async (l: Layer) => ({ l, image: await this.decodeAhead(l, blobFor, seen) });
    for await (const { l, image } of inOrder(d.layers, MAX_DECODING, ahead)) if (await this.loadLayer(l, blobFor, image)) out.push(l);
    const missing = d.layers.length - out.length;
    d.layers = out;
    if (d.active !== null && !out.some((l) => l.id === d.active)) d.active = out[out.length - 1]?.id ?? null;
    return { doc: d, missing };
  }

  /** Pixels of an image layer that is not loaded yet (null: nothing to decode, or it fails when its turn comes). */
  private async decodeAhead(l: Layer, blobFor: BlobLookup, seen: Set<string>): Promise<FittedBitmap | null> {
    if (l.text || l.media || this.assets.bitmaps.has(l.src) || seen.has(l.src)) return null;
    seen.add(l.src); // layers that share an image: decoded once
    try {
      const b = await blobFor(l.src);
      return b ? await this.assets.decode(b) : null;
    } catch {
      return null;
    }
  }
  /** Whether the layer can be shown. `image`: its pixels, if they are decoded already. */
  private async loadLayer(l: Layer, blobFor: BlobLookup, image: FittedBitmap | null): Promise<boolean> {
    if (l.text) {
      await this.fonts.load(l.text, l.id);
      this.text.refresh(l);
      return true;
    }
    if (l.media && !this.playback.players.has(l.src)) return this.loadMedia(l, l.media.kind, blobFor);
    return this.loadImage(l, blobFor, image);
  }
  /** Video / GIF: the stored file reopens through an object URL (never read whole). */
  private async loadMedia(l: Layer, kind: 'video' | 'gif', blobFor: BlobLookup): Promise<boolean> {
    const b = await blobFor(l.src);
    if (!b) return false;
    try {
      const p = await this.playback.open(b, kind);
      this.playback.players.set(l.src, p);
      if (!this.assets.bitmaps.has(l.src)) this.assets.register(l.src, await this.assets.fit(await createImageBitmap(p.poster)), l.name);
      this.assets.setFile(l.src, b);
      return true;
    } catch (err) {
      toast(`No se pudo reabrir «${l.name}»: ${(err as Error).message}`);
      return false;
    }
  }
  private async loadImage(l: Layer, blobFor: BlobLookup, image: FittedBitmap | null): Promise<boolean> {
    const loaded = this.assets.bitmaps.has(l.src);
    if (loaded && this.assets.source(l.src)) return true;
    const b = await blobFor(l.src);
    if (!b) return loaded;
    try {
      if (!loaded) this.assets.register(l.src, image ?? (await this.assets.decode(b)), l.name);
      this.assets.setFile(l.src, b);
      return true;
    } catch {
      return false;
    }
  }
}
