/**
 * What can be copied from one layer onto another (undoable):
 *  - «Estilo»: its layer style (shadows, glows), opacity and blend mode.
 *  - «Circuito»: its whole circuit-bending setup (cables, knobs, stages, seed, motion).
 */
import { getLayer, type Layer } from '../doc';
import { cloneStyle, type LayerStyle } from '../layerstyle';
import { cloneState, type GlitchState } from '../model';
import { toast } from '../ui/toast';
import { cleanFx, type DocumentStore } from './document';

interface LayerLook {
  opacity: number;
  blend: Layer['blend'];
  /** Layer style (shadows, glows); undefined = the layer had none. */
  style?: LayerStyle;
  /** Name of the layer it was copied from. */
  from: string;
}

export class LookClipboard {
  style: LayerLook | null = null;
  circuit: { fx: GlitchState; from: string } | null = null;

  constructor(private readonly store: DocumentStore) {}

  copyStyle(id: string): void {
    const l = getLayer(this.store.doc, id);
    if (!l) return;
    this.style = { opacity: l.opacity, blend: l.blend, style: l.style ? cloneStyle(l.style) : undefined, from: l.name };
    toast(`Estilo de «${l.name}» copiado`);
  }
  pasteStyle(id: string): void {
    const st = this.style;
    if (!st) return toast('No hay ningún estilo copiado');
    this.pasteOnto(id, `Estilo de «${st.from}» pegado en`, (x) => {
      x.opacity = st.opacity;
      x.blend = st.blend;
      if (st.style) x.style = cloneStyle(st.style);
      else delete x.style;
    });
  }
  copyCircuit(id: string): void {
    const l = getLayer(this.store.doc, id);
    if (!l) return;
    this.circuit = { fx: cloneState(l.fx ?? cleanFx()), from: l.name };
    toast(`Circuito de «${l.name}» clonado`);
  }
  pasteCircuit(id: string): void {
    const c = this.circuit;
    if (!c) return toast('No hay ningún circuito clonado');
    this.pasteOnto(id, `Circuito de «${c.from}» soldado en`, (x) => {
      x.fx = cloneState(c.fx);
    });
  }
  private pasteOnto(id: string, done: string, apply: (l: Layer) => void): void {
    const l = getLayer(this.store.doc, id);
    if (!l) return;
    if (l.locked) return toast('Capa bloqueada');
    this.store.editLayer(id, apply);
    toast(`${done} «${l.name}»`);
  }
}
