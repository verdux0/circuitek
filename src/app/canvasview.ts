/** The viewer: zoom / pan / transform (Viewport), the zoom buttons, the A/B button and the crop tool. */
import { toCrop } from '../crop';
import { getLayer, resizeDoc } from '../doc';
import { CropTool } from '../ui/croptool';
import { byId } from '../ui/dom';
import { toast } from '../ui/toast';
import { Viewport } from '../ui/viewport';
import type { Assets } from './assets';
import type { DocumentStore } from './document';
import type { Preview } from './preview';

export interface CanvasViewHooks {
  /** Double click on a layer. */
  openText(id: string): void;
  closeText(): void;
  contextMenu(id: string | null, x: number, y: number): void;
  /** The view was zoomed or panned. */
  moved(): void;
}

export class CanvasView {
  readonly viewport: Viewport;
  readonly cropTool: CropTool;
  private resolutionTimer = 0;

  constructor(
    private readonly store: DocumentStore,
    assets: Assets,
    private readonly preview: Preview,
    private readonly hooks: CanvasViewHooks,
  ) {
    const { canvas } = preview;
    this.viewport = new Viewport(byId('stage'), {
      doc: () => store.doc,
      bitmaps: assets.bitmaps,
      result: canvas,
      resultSize: () => [canvas.width, canvas.height],
      select: store.select,
      layerLive: (id, patch) =>
        store.editDoc((d) => {
          const l = getLayer(d, id);
          if (l) Object.assign(l, patch);
        }, 'live'),
      layerEnd: () => store.editDoc(() => {}, 'end'),
      viewChanged: () => this.viewChanged(),
      open: hooks.openText,
      contextMenu: hooks.contextMenu,
    });
    preview.onPresent = () => this.viewport.present();
    this.cropTool = this.createCropTool();
    byId('view-hud').addEventListener('click', (e) => {
      const z = (e.target as HTMLElement).closest<HTMLElement>('[data-z]')?.dataset.z;
      if (z === 'in') this.zoomIn();
      else if (z === 'out') this.zoomOut();
      else if (z === 'fit') this.viewport.fit();
      else if (z === 'one' || z === 'pct') this.actualSize();
    });
    const ab = byId('btn-ab');
    ab.addEventListener('pointerdown', (e) => {
      ab.setPointerCapture(e.pointerId);
      preview.compare(true);
    });
    ab.addEventListener('pointerup', () => preview.compare(false));
    ab.addEventListener('pointercancel', () => preview.compare(false));
  }

  /** Crop tool: a non-destructive view window (see crop.ts). */
  private createCropTool(): CropTool {
    const { store, viewport } = this;
    return new CropTool(byId('viewer'), byId('stage'), viewport, {
      doc: () => store.doc,
      apply: (r, discard) => {
        if (discard) {
          // Destructive on request: the canvas becomes the rectangle (the glitch pattern is recomputed).
          store.editDoc((d) => {
            resizeDoc(d, r.w, r.h, -r.x, -r.y);
            delete d.crop;
          }, 'once');
          toast(`Lienzo recortado a ${r.w}×${r.h} (Ctrl+Z lo deshace)`);
        } else {
          const before = store.doc.crop;
          store.editDoc((d) => {
            const c = toCrop(d.w, d.h, r);
            if (c) d.crop = c;
            else delete d.crop;
          }, 'once');
          toast(store.doc.crop ? `Recorte ${r.w}×${r.h} · el original no se toca (C para reajustarlo)` : before ? 'Recorte quitado: se ve todo el lienzo' : 'Sin recorte');
        }
        viewport.fit();
      },
      closed: this.preview.request,
    });
  }
  readonly openCrop = (): void => {
    if (this.store.isEmpty) return toast('Importa una imagen primero');
    this.hooks.closeText();
    this.cropTool.open();
  };

  private viewChanged(): void {
    const { viewport } = this;
    this.hooks.moved();
    this.cropTool.position();
    byId('zoom-pct').textContent = `${Math.round(viewport.zoom * 100)}%`;
    clearTimeout(this.resolutionTimer);
    this.resolutionTimer = window.setTimeout(() => {
      const { doc } = this.store;
      this.preview.fitResolution(Math.max(doc.w, doc.h) * viewport.zoom * (window.devicePixelRatio || 1));
    }, 220);
  }
  readonly zoomIn = (): void => this.viewport.zoomBy(1.25);
  readonly zoomOut = (): void => this.viewport.zoomBy(0.8);
  readonly fit = (): void => this.viewport.fit();
  readonly actualSize = (): void => this.viewport.zoomTo(1);

  /** Blinks the viewer (the document was captured). */
  flash(): void {
    const el = byId('viewer');
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
  }
}
