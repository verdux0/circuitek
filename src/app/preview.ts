/** The live preview: owns the engine, the canvas it draws on and the render loop. */
import { Engine, PREVIEW_MAX, PREVIEW_MAX_ZOOMED } from '../engine';
import type { Layer } from '../doc';
import type { SourceProvider } from '../gl/renderer';
import { rasterTextAt } from '../text';
import { byId } from '../ui/dom';
import type { Assets } from './assets';
import type { DocumentStore } from './document';
import type { Playback } from './playback';

export class Preview {
  readonly engine: Engine;
  readonly canvas = byId<HTMLCanvasElement>('screen');
  readonly ctx = this.canvas.getContext('2d', { willReadFrequently: false })!;
  /** Preview renders since load (the tests measure real fps with it). */
  presents = 0;
  /** Adaptive preview resolution: grows when zooming in so the glitch stays sharp. */
  private maxSide = PREVIEW_MAX;
  private showOriginal = false;
  private frame = 0;
  /** The canvas has new pixels (or the document is empty): show them. */
  onPresent: () => void = () => {};
  /** A frame of a document with layers has just been drawn. */
  onRendered: () => void = () => {};

  /** Pixels for the engine; every layer also carries frame N of the effects clock. */
  readonly provider: SourceProvider = {
    source: (l, pxScale) => {
      const r = this.sourceOf(l, pxScale);
      if (r) {
        // Undefined while never played → the base state.
        r.noise = this.playback.anim.current;
        r.loop = this.playback.anim.loopFrames;
      }
      return r;
    },
  };

  /** `fontEpoch` changes when a font arrives late, so text is rasterized again. */
  constructor(
    private readonly store: DocumentStore,
    private readonly assets: Assets,
    private readonly playback: Playback,
    private readonly fontEpoch: () => number,
  ) {
    try {
      this.engine = new Engine(this.provider);
    } catch (err) {
      document.body.innerHTML = `<div class="fatal"><h1>Este navegador no tiene WebGL2</h1><p>${(err as Error).message}</p><p>Prueba con una versión reciente de Chrome, Edge, Firefox o Safari.</p></div>`;
      throw err;
    }
    this.engine.onLayerReady = () => this.request();
    this.engine.onPresent = () => this.onPresent();
  }

  /**
   * Pixels for each layer at the resolution the GPU needs: image proxy (≤1600 px) or full
   * bitmap; text rasterized at a power-of-two scale so zooming does not re-raster every step.
   */
  private sourceOf(l: Layer, pxScale: number): ReturnType<SourceProvider['source']> {
    if (l.text) {
      const t = l.text;
      const k = Math.min(2 ** Math.ceil(Math.log2(Math.max(pxScale, 1 / 16))), 4096 / Math.max(l.w, l.h));
      return { key: `${l.src}@${k}#${this.fontEpoch()}`, w: Math.max(1, Math.round(l.w * k)), h: Math.max(1, Math.round(l.h * k)), load: () => rasterTextAt(t, l.w, l.h, k) };
    }
    if (l.media) {
      // Live frame straight from the player (the poster bitmap below covers the reopen gap).
      const pl = this.playback.players.get(l.src);
      if (pl) return { key: `${l.src}#m`, w: pl.w, h: pl.h, frame: pl.frame, stamp: pl.stamp, liveOnly: pl.playing, load: () => pl.source() };
    }
    const bm = this.assets.bitmaps.get(l.src);
    if (!bm) return null;
    const proxy = bm.proxy as ImageBitmap;
    if (bm.proxyW < l.w && pxScale * l.w <= bm.proxyW * 1.05) return { key: `${l.src}#p`, w: proxy.width, h: proxy.height, load: () => proxy };
    return { key: `${l.src}#f`, w: l.w, h: l.h, load: () => bm.full as TexImageSource };
  }

  /** Whether a render is already scheduled. */
  get pending(): boolean {
    return this.frame !== 0;
  }
  /** Draws the document on the next animation frame (many requests → one render). */
  readonly request = (): void => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const { doc } = this.store;
      const has = doc.layers.length > 0;
      document.body.classList.toggle('has-image', has);
      byId('empty').hidden = has;
      if (!has) return this.onPresent();
      this.engine.setDocSize(doc.w, doc.h, this.maxSide);
      this.engine.renderPreview(doc, this.ctx, this.showOriginal);
      this.presents++;
      this.onRendered();
    });
  };

  /** Smallest preview bucket that gives >= 1 preview pixel per device pixel, capped. */
  fitResolution(devicePixels: number): void {
    const next = [PREVIEW_MAX, 2048, 3072, PREVIEW_MAX_ZOOMED].find((b) => b >= devicePixels) ?? PREVIEW_MAX_ZOOMED;
    if (next === this.maxSide) return;
    this.maxSide = next;
    this.request();
  }

  /** A/B: shows the document without effects while `on`. */
  compare(on: boolean): void {
    if (this.showOriginal === on) return;
    this.showOriginal = on;
    byId('badge').hidden = !on;
    byId('btn-ab').classList.toggle('pressed', on);
    this.request();
  }
}
