/**
 * Ctrl+C / Ctrl+X / Ctrl+V on layers. The copied layer lives here (it references bitmaps by
 * key, which stay loaded); the system clipboard gets a token so a later Ctrl+V can tell our
 * layer apart from an image copied in another app (that one is imported instead).
 */
import { cloneLayer, newId, pasteLayer, type Layer } from '../doc';
import { hasTextSelection } from '../ui/dom';
import type { LayersPanel } from '../ui/layers';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { DocumentStore } from './document';
import type { Importer } from './importer';

const TOKEN_PREFIX = 'circuitek/layer:';

function isTyping(t: EventTarget | null): boolean {
  return t instanceof HTMLElement && (t.matches('input, textarea, select') || t.isContentEditable);
}

export class LayerClipboard {
  private layer: Layer | null = null;
  private token = '';
  /** Token waiting for the browser's copy event. */
  private pendingToken = '';
  private pastes = 0;
  private pasteSeen = false;

  constructor(
    private readonly store: DocumentStore,
    private readonly assets: Assets,
    private readonly layersPanel: LayersPanel,
    private readonly importer: Importer,
    private readonly fitView: () => void,
  ) {
    document.addEventListener('copy', (e) => this.claim(e));
    document.addEventListener('cut', (e) => this.claim(e));
    window.addEventListener('paste', (e) => this.onPaste(e));
  }

  get hasLayer(): boolean {
    return this.layer !== null;
  }
  copy(cutIt: boolean): void {
    const l = this.store.active;
    if (!l) return;
    this.layer = cloneLayer(l);
    this.pastes = 0;
    this.token = TOKEN_PREFIX + newId('C');
    this.pendingToken = this.token;
    // When no copy event follows (some browsers without a selection), try the async API.
    setTimeout(() => {
      if (this.pendingToken) void navigator.clipboard?.writeText(this.pendingToken).catch(() => {});
      this.pendingToken = '';
    });
    if (!cutIt) return toast(`Capa «${l.name}» copiada · Ctrl+V para pegar`);
    if (l.locked) return toast('Capa bloqueada: copiada, no cortada');
    this.layersPanel.deleteActive(false);
    toast(`Capa «${l.name}» cortada`);
  }
  readonly paste = (): void => {
    const src = this.layer;
    if (!src) return toast('No hay ninguna capa copiada');
    if (!src.text && !this.assets.bitmaps.has(src.src)) return toast('La imagen de la capa copiada ya no está disponible');
    this.store.editDoc((d) => {
      const empty = d.layers.length === 0;
      const l = pasteLayer(d, src, ++this.pastes);
      l.name = l.name.endsWith(' copia') ? l.name : `${l.name} copia`.slice(0, 80);
      l.autoName = l.text ? false : l.autoName;
      if (empty) {
        l.x = d.w / 2;
        l.y = d.h / 2;
      }
    }, 'once');
    if (this.store.doc.layers.length === 1) this.fitView();
    toast('Capa pegada');
  };
  /** Ctrl+V: the paste event normally follows; if the browser sends none, pastes the copied layer. */
  expectPaste(): void {
    this.pasteSeen = false;
    setTimeout(() => !this.pasteSeen && this.layer && this.paste(), 120);
  }

  /** Puts the token of the layer just copied / cut on the clipboard (text selections keep the normal copy). */
  private claim(e: ClipboardEvent): void {
    if (!this.pendingToken || isTyping(e.target) || hasTextSelection()) return;
    e.clipboardData?.setData('text/plain', this.pendingToken);
    e.preventDefault();
    this.pendingToken = '';
  }
  private onPaste(e: ClipboardEvent): void {
    if (isTyping(e.target)) return;
    this.pasteSeen = true;
    const dt = e.clipboardData;
    const text = dt?.getData('text/plain') ?? '';
    const files = [...(dt?.items ?? [])]
      .filter((i) => i.kind === 'file' && (i.type.startsWith('image/') || i.type.startsWith('video/')))
      .map((i) => i.getAsFile())
      .filter((f): f is File => !!f);
    e.preventDefault();
    // Our own token, or nothing importable on the clipboard: paste the copied layer.
    if (this.layer && (text === this.token || !files.length)) return this.paste();
    if (files.length) void this.importer.importFiles(files);
  }
}
