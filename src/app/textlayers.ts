/** Text layers: adding and editing them, the font list and the user's own font files. */
import { emptyDoc, getLayer, insertAboveActive, makeLayer, textLayerName, type EditPhase, type Layer } from '../doc';
import { catalogLoaded, pickVariant } from '../fontlib';
import type { Session } from '../session';
import { BUNDLED_FONTS, DEFAULT_TEXT, SYSTEM_FONTS, cssFont, loadFontFile, measureText, queryLocalFamilies, rasterText, textWeight, type TextProps } from '../text';
import { byId, hiddenFileInput } from '../ui/dom';
import { FontPicker, type PickItem } from '../ui/fontpicker';
import { TextEditor } from '../ui/textedit';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { CanvasView } from './canvasview';
import { cleanFx, type DocumentStore } from './document';
import type { FontManager } from './fontmanager';

export class TextLayers {
  readonly picker: FontPicker;
  /** The editor over the canvas. */
  readonly editor: TextEditor;
  readonly pickFontFile: () => void;
  private pickSeq = 0;

  /** `syncPanel` redraws the text panel (font lists, notes under the font). */
  constructor(
    private readonly store: DocumentStore,
    private readonly assets: Assets,
    private readonly fonts: FontManager,
    private readonly view: CanvasView,
    private readonly session: Session,
    private readonly syncPanel: () => void,
  ) {
    this.picker = new FontPicker({
      extra: () => ({ system: [...BUNDLED_FONTS, ...SYSTEM_FONTS], local: fonts.local, user: fonts.files }),
      current: () => {
        const t = store.active?.text;
        return t ? { fontId: t.fontId, family: t.font } : null;
      },
      apply: (it, phase) => this.applyFont(it, phase),
    });
    this.editor = new TextEditor(byId('stage'), view.viewport, {
      doc: () => store.doc,
      live: (id, content) => void this.edit(id, { content }, 'live'),
      end: (id) => this.endTyping(id),
    });
    this.pickFontFile = hiddenFileInput('.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2', (f) => void this.useFontFile(f));
  }

  private applyFont(it: PickItem, phase: EditPhase): void {
    const my = ++this.pickSeq;
    const l = this.store.active;
    if (!l?.text) return;
    const patch: Partial<TextProps> = { font: it.family, fontId: it.key, weight: undefined };
    if (it.entry) {
      // Keep the weight / style as close as this family allows.
      const p = pickVariant(it.entry, textWeight(l.text), l.text.italic);
      if (p) Object.assign(patch, { italic: p.italic, bold: p.weight >= 600, weight: p.weight === 400 || p.weight === 700 ? undefined : p.weight });
    }
    // Browsing fast: a slower font that arrives late must not replace the newer choice.
    void this.edit(l.id, patch, phase, () => my === this.pickSeq);
  }

  /** Re-measures a text layer (its box follows the text, the center stays) and refreshes its UI raster. */
  refresh(l: Layer): void {
    if (!l.text) return;
    const { w, h } = measureText(l.text);
    l.w = w;
    l.h = h;
    if (l.autoName !== false) l.name = textLayerName(l.text.content);
    const key = 'T|' + JSON.stringify([l.text, w, h]);
    const { bitmaps } = this.assets;
    if (!bitmaps.has(key)) {
      const c = rasterText(l.text, w, h);
      bitmaps.set(key, { full: c, proxy: c, proxyW: c.width });
    }
    l.src = key;
  }
  /** A font arrived after the text was drawn: re-measure and re-rasterize the layers that use it. */
  private refreshLayersUsing(font: string): void {
    this.fonts.epoch++;
    for (const l of this.store.doc.layers) {
      if (l.text?.font !== font) continue;
      this.assets.bitmaps.delete(l.src);
      this.refresh(l);
    }
    this.store.onChange(false, true);
  }

  /**
   * Changes text properties. Font changes wait for the font to load so the box is measured right;
   * `wanted` is asked after that wait (false = a newer choice has replaced this one).
   */
  async edit(id: string, patch: Partial<TextProps>, phase: EditPhase, wanted?: () => boolean): Promise<void> {
    const { store, fonts } = this;
    const l = getLayer(store.doc, id);
    if (!l?.text) return;
    // The bold toggle drops an exact variant weight (700 / 400 again).
    if ('bold' in patch && !('weight' in patch)) patch = { ...patch, weight: undefined };
    const next: TextProps = { ...l.text, ...patch };
    if (next.weight === undefined) delete next.weight;
    if (next.fontId === undefined) delete next.fontId;
    const fontChange = 'font' in patch || 'fontId' in patch || 'bold' in patch || 'italic' in patch || 'weight' in patch;
    if (fontChange) await fonts.load(next, id);
    if (wanted && !wanted()) return;
    store.editDoc((d) => {
      const x = getLayer(d, id);
      if (!x?.text) return;
      x.text = { ...next };
      this.refresh(x);
    }, phase);
    if (fontChange || !('content' in patch)) return;
    // Typing applies at once (no await keeps keystrokes in order). If new characters need a
    // subset that is not loaded yet, the text is re-rasterized when it arrives.
    if (!document.fonts.check(cssFont({ ...next, size: 32 }), next.content || 'A')) void fonts.load(next, id).then(() => this.refreshLayersUsing(next.font));
    else if (catalogLoaded()) void fonts.load(next, id).then(this.syncPanel);
  }

  /** T: new text layer in the middle of what you are looking at, ready to type. */
  async add(): Promise<void> {
    const { store } = this;
    const { viewport } = this.view;
    const first = store.isEmpty;
    const base = first ? emptyDoc() : store.doc;
    const t: TextProps = { ...DEFAULT_TEXT, size: Math.max(16, Math.round(Math.min(base.w, base.h) * 0.14)) };
    await this.fonts.load(t);
    let id = '';
    store.editDoc((d) => {
      if (first) Object.assign(d, emptyDoc(), { bg: d.bg, transparent: d.transparent });
      const { w, h } = measureText(t);
      const l: Layer = { ...makeLayer(d, '', w, h, ''), text: t, autoName: true, scaleX: 1, scaleY: 1, fx: cleanFx() };
      if (!first) {
        // Center of the visible area, clamped to the canvas.
        const z = viewport.zoom;
        l.x = Math.min(d.w, Math.max(0, (viewport.stage.width() / 2 - viewport.stage.x()) / z));
        l.y = Math.min(d.h, Math.max(0, (viewport.stage.height() / 2 - viewport.stage.y()) / z));
      }
      this.refresh(l);
      insertAboveActive(d, l);
      id = l.id;
    }, 'once');
    if (first) viewport.fit();
    // Wait for the frame so the editor lands on the final camera.
    requestAnimationFrame(() => this.editor.open(id, true));
  }

  openEditor(id: string): void {
    const l = getLayer(this.store.doc, id);
    if (!l?.text) return;
    if (l.locked) return toast('Capa bloqueada');
    this.store.select(id);
    this.editor.open(id);
  }
  private endTyping(id: string): void {
    const l = getLayer(this.store.doc, id);
    this.store.editDoc((d) => {
      // An empty text layer is removed when you leave the editor.
      if (!l?.text || l.text.content.trim()) return;
      d.layers = d.layers.filter((x) => x.id !== id);
      if (d.active === id) d.active = d.layers[d.layers.length - 1]?.id ?? null;
    }, 'end');
  }

  async listLocalFonts(): Promise<void> {
    try {
      const fams = await queryLocalFamilies();
      if (!fams) return toast('Este navegador no deja listar las fuentes del equipo (usa Chrome o Edge, o «Cargar fuente…»)');
      this.fonts.local = fams;
      this.fonts.version++;
      this.syncPanel();
      toast(`${fams.length} fuentes del equipo disponibles en la lista`);
    } catch {
      toast('Permiso denegado para leer las fuentes del equipo');
    }
  }
  private async useFontFile(f: File): Promise<void> {
    try {
      const family = await loadFontFile(f);
      this.fonts.addFile(family, f);
      this.session.addFont(family, f);
      const l = this.store.active;
      if (l?.text) await this.edit(l.id, { font: family, fontId: `user:${family}`, weight: undefined }, 'once');
      else this.syncPanel();
      toast(`Fuente propia «${family}» cargada: se guarda solo en este equipo y no entra en los presets. Tú respondes de su licencia.`);
    } catch (err) {
      const m = err instanceof Error && err.message.startsWith('el archivo') ? err.message : 'está dañado o no es una fuente';
      console.warn('[fuentes] archivo de fuente rechazado:', err);
      toast(`No se pudo usar ese archivo de fuente: ${m}`);
    }
  }
}
