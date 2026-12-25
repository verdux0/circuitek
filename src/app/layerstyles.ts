/** «Estilo de capa»: the shadows and glows of a layer (dialog, clear, show / hide them all). */
import { getLayer } from '../doc';
import { addedEffects, cloneStyle, defaultStyle, type EffectKey } from '../layerstyle';
import { StyleDialog } from '../ui/styledialog';
import { toast } from '../ui/toast';
import type { DocumentStore } from './document';

export class LayerStyles {
  private readonly dialog: StyleDialog;

  constructor(private readonly store: DocumentStore, private readonly closeText: () => void) {
    this.dialog = new StyleDialog({
      doc: () => store.doc,
      edit: (id, fn) =>
        store.editDoc((d) => {
          const l = getLayer(d, id);
          if (!l) return;
          l.style ??= defaultStyle();
          fn(l.style, d);
        }, 'live'),
      finish: (id, commit, before) => {
        if (!commit) {
          // Cancel: back to the style and light the dialog started with (then no undo step is left).
          store.editDoc((d) => {
            const l = getLayer(d, id);
            if (l) {
              if (before.style) l.style = cloneStyle(before.style);
              else delete l.style;
            }
            if (before.light) d.light = { ...before.light };
            else delete d.light;
          }, 'live');
        }
        store.editDoc(() => {}, 'end');
      },
    });
  }

  open(id: string, focus?: EffectKey): void {
    const l = getLayer(this.store.doc, id);
    if (!l) return;
    if (l.locked) return toast('Capa bloqueada');
    this.closeText();
    this.store.select(id);
    this.dialog.open(id, focus);
  }
  clear(id: string): void {
    this.store.editDoc((d) => {
      const l = getLayer(d, id);
      if (l) delete l.style;
    }, 'once');
    toast('Estilo de capa borrado');
  }

  /** The layer has effects (shown or hidden). */
  has(id: string): boolean {
    return addedEffects(getLayer(this.store.doc, id)?.style).length > 0;
  }
  /** Some layer of the document has effects (shown or hidden). */
  get any(): boolean {
    return this.store.doc.layers.some((l) => addedEffects(l.style).length > 0);
  }
  get anyShown(): boolean {
    return this.store.doc.layers.some((l) => l.style?.enabled && addedEffects(l.style).length > 0);
  }
  /** Hide all effects / show all effects of the document (one undo step). */
  readonly toggleAll = (): void => {
    if (!this.any) return toast('Ninguna capa tiene efectos');
    const show = !this.anyShown;
    this.store.editDoc((d) => {
      for (const l of d.layers) if (l.style) l.style.enabled = show;
    }, 'once');
    toast(show ? 'Efectos de capa visibles' : 'Efectos de capa ocultos');
  };
}
