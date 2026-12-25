/**
 * Orchestrates rendering of the layered document: GPU compositor (layers, per-layer effects,
 * blend modes).
 * One WebGL context serves the live preview and the thumbnails (layer textures are shared);
 * exports use a fresh context that streams layer by layer and is destroyed afterwards.
 */
import { GLRenderer, type SourceProvider } from './gl/renderer';
import { EncoderClient } from './encoder/client';
import type { DocState } from './doc';
import { extractRect, viewSize } from './crop';

export const PREVIEW_MAX = 1280;
/** Upper bound for the adaptive preview resolution when zoomed in. */
export const PREVIEW_MAX_ZOOMED = 4096;
export const THUMB_MAX = 320;
/** Hard cap for the document (megapixels) to keep exports within memory. */
export const MAX_MEGAPIXELS = 48;

export function fitSize(w: number, h: number, max: number): [number, number] {
  const k = Math.min(1, max / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

export class Engine {
  private enc = new EncoderClient();
  readonly gl: GLRenderer;
  previewW = 0;
  previewH = 0;
  private previewMax = PREVIEW_MAX;
  /** Called whenever new pixels land in the preview canvas. */
  onPresent: () => void = () => {};
  /** A per-layer encoder finished in the background: render again. */
  onLayerReady: () => void = () => {};

  constructor(private provider: SourceProvider) {
    this.gl = this.newRenderer(provider);
    this.gl.onAsync = () => this.onLayerReady();
  }

  get maxSize(): number {
    return Math.min(this.gl.maxSize, 16384);
  }

  /** Recomputes the preview size for a document; returns true if it changed. */
  setDocSize(w: number, h: number, previewMax = this.previewMax): boolean {
    this.previewMax = previewMax;
    const [pw, ph] = fitSize(w, h, Math.min(previewMax, this.maxSize));
    const changed = pw !== this.previewW || ph !== this.previewH;
    this.previewW = pw;
    this.previewH = ph;
    return changed;
  }

  /** Draws the live preview into `ctx`. `original` = no effects at all (A/B). */
  renderPreview(doc: DocState, ctx: CanvasRenderingContext2D, original = false): void {
    if (!doc.layers.length) return;
    this.setDocSize(doc.w, doc.h);
    const c = ctx.canvas;
    const [w, h] = [this.previewW, this.previewH];
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    this.gl.render({ doc, layerFx: !original, w, h });
    // Transparent pixels must not keep the previous frame.
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.gl.canvas, 0, 0);
    this.onPresent();
  }

  /** A renderer with its own WebGL context and pixel provider (exports render frame by frame). */
  newRenderer(provider: SourceProvider): GLRenderer {
    return new GLRenderer(provider, (img, p, seed) => this.enc.run(img, p, seed));
  }

  /**
   * What the document shows (its crop, or the whole canvas) at exactly outW × outH: the canvas is
   * rendered WHOLE at the matching scale (so the glitch pattern is the one of the uncropped image)
   * and the crop is cut out of it. Without a crop it is just the full render.
   */
  private async renderView(r: GLRenderer, doc: DocState, outW: number, outH: number, stream = false): Promise<ImageData> {
    const c = doc.crop;
    if (!c) return r.renderFinal({ doc, layerFx: true, w: outW, h: outH }, stream);
    let fw = Math.max(outW, Math.round(outW / c.w));
    let fh = Math.max(outH, Math.round(outH / c.h));
    // Very small crops exported large could ask for more than the GPU allows: render the most it
    // can and scale the cut-out up to the requested size (rare; the size stays exact).
    const k = Math.min(1, this.maxSize / Math.max(fw, fh));
    fw = Math.max(1, Math.round(fw * k));
    fh = Math.max(1, Math.round(fh * k));
    const full = await r.renderFinal({ doc, layerFx: true, w: fw, h: fh }, stream);
    const cw = Math.max(1, Math.min(fw, Math.round(outW * k)));
    const ch = Math.max(1, Math.min(fh, Math.round(outH * k)));
    const rx = Math.max(0, Math.min(fw - cw, Math.round(c.x * fw)));
    const ry = Math.max(0, Math.min(fh - ch, Math.round(c.y * fh)));
    const cut = new ImageData(extractRect(full.data, fw, { x: rx, y: ry, w: cw, h: ch }), cw, ch);
    if (cw === outW && ch === outH) return cut;
    const src = new OffscreenCanvas(cw, ch);
    src.getContext('2d')!.putImageData(cut, 0, 0);
    const dst = new OffscreenCanvas(outW, outH);
    const g = dst.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src, 0, 0, outW, outH);
    return g.getImageData(0, 0, outW, outH);
  }

  /** Every stage (encoders awaited) at w × h (the crop's size) with renderer `r`: one exported frame. */
  renderWith(r: GLRenderer, doc: DocState, w: number, h: number): Promise<ImageData> {
    return this.renderView(r, doc, w, h);
  }

  async renderThumb(doc: DocState): Promise<ImageData> {
    const [w, h] = fitSize(...viewSize(doc.w, doc.h, doc.crop), THUMB_MAX);
    return this.renderView(this.gl, doc, w, h);
  }

  /** Full pipeline at preview size, returned as pixels (used by tests). */
  async renderPreviewPixels(doc: DocState): Promise<ImageData> {
    this.setDocSize(doc.w, doc.h);
    return this.gl.renderFinal({ doc, layerFx: true, w: this.previewW, h: this.previewH });
  }

  /** Renders the document at full resolution and encodes it to PNG or JPEG. */
  async exportFull(
    doc: DocState, type: 'image/png' | 'image/jpeg', onStep: (msg: string) => void = () => {},
    opts: { scale?: number; quality?: number } = {},
  ): Promise<{ blob: Blob; w: number; h: number }> {
    const k = opts.scale ?? 1;
    // The crop's size (or the canvas'), scaled.
    const [vw, vh] = viewSize(doc.w, doc.h, doc.crop);
    const [w, h] = fitSize(Math.max(1, Math.round(vw * k)), Math.max(1, Math.round(vh * k)), this.maxSize);
    onStep(`GPU ${w}×${h} · ${doc.layers.length} capa${doc.layers.length === 1 ? '' : 's'}`);
    const r = this.newRenderer(this.provider);
    try {
      const img = await this.renderView(r, doc, w, h, true);
      onStep('Codificando');
      const cv = new OffscreenCanvas(w, h);
      cv.getContext('2d')!.putImageData(img, 0, 0);
      const blob = await cv.convertToBlob(type === 'image/jpeg' ? { type, quality: opts.quality ?? 0.95 } : { type });
      return { blob, w, h };
    } finally {
      r.dispose();
    }
  }

  get memory(): { caches: number; sources: number; work: number } {
    return this.gl.memory;
  }
}
