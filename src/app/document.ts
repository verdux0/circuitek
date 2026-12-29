/**
 * Owner of the document and its undo history: everything that reads or changes the document
 * goes through here.
 *
 * The layered document is the whole editing state: every layer carries its own effects (`fx`).
 * There are no global effects; the single effects editor (knobs, cables, stages, presets,
 * random, variants) always edits the active layer.
 */
import { cloneDoc, emptyDoc, fxTargetId, getLayer, type DocState, type EditPhase, type Layer } from '../doc';
import { History } from '../history';
import { cloneState, defaultState, sanitizeState, type GlitchState } from '../model';
import { freshSeed } from '../prng';
import { toast } from '../ui/toast';

/** Pre-layers versions kept the last glitch settings here: used as the first layer's effects. */
const LEGACY_STORE_KEY = 'circuitek:state:v1';

function legacyState(): GlitchState | null {
  try {
    const raw = localStorage.getItem(LEGACY_STORE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Clean effects (nothing connected): new text layers start sharp. */
export function cleanFx(): GlitchState {
  const fx = defaultState();
  fx.cables = [];
  fx.seed = freshSeed();
  return fx;
}
/** Shown (disabled) when no layer is selected. */
const NO_FX = cleanFx();

export class DocumentStore {
  private current: DocState = emptyDoc();
  private readonly history = new History<DocState>();
  /** Document JSON when the drag in progress started. */
  private dragStart: string | null = null;
  /**
   * Called after every change. `full` = also rebuild the widgets that would break a drag;
   * `docTouched` = the document itself changed.
   */
  onChange: (full: boolean, docTouched: boolean) => void = () => {};

  /* ---- reading ---- */
  get doc(): DocState {
    return this.current;
  }
  get isEmpty(): boolean {
    return this.current.layers.length === 0;
  }
  /** The selected layer. */
  get active(): Layer | undefined {
    return getLayer(this.current, this.current.active);
  }
  /** The document as JSON (to compare two moments). */
  json(): string {
    return JSON.stringify(this.current);
  }
  /** Layer whose effects the controls edit: the selected one, else the main image. */
  get fxLayer(): Layer | undefined {
    const l = getLayer(this.current, fxTargetId(this.current));
    if (l && !l.fx) l.fx = cleanFx();
    return l;
  }
  /** The glitch settings the knobs, cables and stages are editing right now. */
  get fx(): GlitchState {
    return this.fxLayer?.fx ?? NO_FX;
  }
  /** Effects for a brand-new image layer: the active layer's (so a stack keeps its look) or the default. */
  newLayerFx(): GlitchState {
    const a = this.active;
    if (a?.fx && !a.text) return cloneState(a.fx);
    return legacyState() ?? defaultState();
  }
  /** A copy of the document with `fx` as the effects being edited (variant thumbnails). */
  withFx(fx: GlitchState): DocState {
    const d = cloneDoc(this.current);
    const l = getLayer(d, fxTargetId(d));
    if (l) l.fx = fx;
    return d;
  }

  /* ---- changing ---- */
  /** Edits the document / its layers. */
  readonly editDoc = (fn: (d: DocState) => void, phase: EditPhase): void => {
    if (phase === 'once') {
      const before = this.json();
      fn(this.current);
      this.pushIfChanged(before);
      this.onChange(true, true);
      return;
    }
    if (phase === 'live') {
      if (!this.dragStart) this.dragStart = this.json();
      fn(this.current);
      this.onChange(false, true);
      return;
    }
    fn(this.current);
    if (this.dragStart) this.pushIfChanged(this.dragStart);
    this.dragStart = null;
    this.onChange(true, true);
  };
  /** Edits the active layer's effects. */
  readonly edit = (fn: (s: GlitchState) => void, phase: EditPhase): void => {
    const l = this.fxLayer;
    if (!l) {
      if (phase === 'once') toast('Importa una imagen para editar sus efectos');
      return;
    }
    const id = l.id;
    this.editDoc((d) => {
      const x = getLayer(d, id);
      if (x?.fx) fn(x.fx);
    }, phase);
  };
  /** Replaces the active layer's effects (presets, random, variants). */
  applyFx(next: GlitchState): void {
    const l = this.fxLayer;
    if (!l) return toast('Importa una imagen primero');
    const id = l.id;
    this.editDoc((d) => {
      const x = getLayer(d, id);
      if (x) x.fx = sanitizeState(next);
    }, 'once');
  }
  /** Resets a layer's effects (nothing connected). */
  clearFx(id: string): void {
    this.editDoc((d) => {
      const l = getLayer(d, id);
      if (l) l.fx = cleanFx();
    }, 'once');
  }
  /** Edits one layer as a single action; locked layers stay as they are. */
  editLayer(id: string, fn: (l: Layer) => void): void {
    this.editDoc((d) => {
      const l = getLayer(d, id);
      if (l && !l.locked) fn(l);
    }, 'once');
  }
  readonly select = (id: string | null): void => {
    if (this.current.active === id) return;
    this.current.active = id;
    this.onChange(true, true);
  };
  /** Swaps in another document (open project, new document), undoable. */
  replace(next: DocState): void {
    this.history.push(cloneDoc(this.current));
    this.restore(cloneDoc(next));
  }
  /** Swaps in a document without leaving an undo step (session of the last visit, undo, redo). */
  restore(next: DocState | null): void {
    if (!next) return;
    this.current = next;
    this.onChange(true, true);
  }

  /* ---- history ---- */
  get historySize(): number {
    return this.history.size;
  }
  get canUndo(): boolean {
    return this.history.canUndo;
  }
  get canRedo(): boolean {
    return this.history.canRedo;
  }
  undo(): void {
    this.restore(this.history.undo(this.current));
  }
  redo(): void {
    this.restore(this.history.redo(this.current));
  }
  /** «Deshacer» in the toast: undoes the edit just made, only if nothing changed since. */
  readonly toastUndo = (msg: string): void => {
    const after = this.json();
    toast(msg, {
      label: 'Deshacer',
      run: () => {
        if (this.json() === after) {
          this.undo();
          toast('Deshecho');
        } else toast('Ha habido cambios desde entonces: usa Deshacer (Ctrl+Z) para volver atrás');
      },
    });
  };
  private pushIfChanged(before: string): void {
    if (before !== this.json()) this.history.push(JSON.parse(before) as DocState);
  }
}
