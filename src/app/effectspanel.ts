/**
 * The effects editor (knobs, rewire boards, stages, seed, presets): shows and edits the effects
 * of the active layer.
 */
import { fxTargetId, getLayer } from '../doc';
import { cloneState, findPair, type GlitchState } from '../model';
import { stateAtFrame } from '../motion';
import { FACTORY_PRESETS, randomState } from '../presets';
import { freshSeed } from '../prng';
import { byId } from '../ui/dom';
import { CABLE_COLORS, RewirePanel } from '../ui/rewire';
import { SliderRow } from '../ui/slider';
import { StagesPanel } from '../ui/stages';
import { toast } from '../ui/toast';
import type { DocumentStore } from './document';
import type { Playback } from './playback';

export class EffectsPanel {
  private readonly effect: SliderRow;
  private readonly filter: SliderRow;
  /** The rewire board, twice over the same state: the full sheet (pop-up) and the inline mini chip. */
  readonly rewire: RewirePanel;
  private readonly miniRewire: RewirePanel;
  private readonly stages: StagesPanel;
  private readonly seed = byId<HTMLInputElement>('seed');
  /** The knobs show the animation instead of the base values. */
  private animated = false;
  /** Reused result object: showing a frame's values allocates nothing. */
  private readonly frameState = {} as GlitchState;

  constructor(private readonly store: DocumentStore, private readonly playback: Playback) {
    const host = { state: () => store.fx, edit: store.edit, toast };
    this.effect = this.knob('effect', 'EFFECT', 'Intensidad global de todos los puentes.');
    this.filter = this.knob('filter', 'FILTER', 'Carácter del glitch: su efecto depende de cada par de pines (ver Recablear).');
    this.rewire = new RewirePanel(host, 'full');
    document.body.append(this.rewire.el);
    this.miniRewire = new RewirePanel({ ...host, expand: this.openRewire }, 'compact');
    byId('mini-rewire').append(this.miniRewire.el);
    this.stages = new StagesPanel(host);
    byId('stages').append(this.stages.el);
    this.initPresetList();
    this.seed.addEventListener('change', () => {
      const v = Math.max(0, Math.min(999999, Math.round(Number(this.seed.value) || 0)));
      store.edit((s) => { s.seed = v; }, 'once');
    });
    byId('btn-dice').addEventListener('click', () => store.edit((s) => { s.seed = freshSeed(); }, 'once'));
    byId('btn-random').addEventListener('click', this.randomize);
    byId('btn-fx-rewire').addEventListener('click', this.openRewire);
    byId('btn-fx-clear').addEventListener('click', () => {
      const l = store.fxLayer;
      if (l) store.clearFx(l.id);
    });
  }

  private knob(key: 'effect' | 'filter', label: string, info: string): SliderRow {
    const { store } = this;
    const row = new SliderRow({
      label, min: 0, max: 100, def: 50, value: store.fx[key], size: 'md', info,
      onInput: (v) => store.edit((s) => { s[key] = v; }, 'live'),
      onChange: () => store.edit(() => {}, 'end'),
    });
    byId(`knob-${key}`).append(row.el);
    return row;
  }
  private initPresetList(): void {
    const list = byId<HTMLSelectElement>('preset-select');
    list.innerHTML = `<option value="">Presets de fábrica…</option>` + FACTORY_PRESETS.map((p, i) => `<option value="${i}">${p.name}</option>`).join('');
    list.addEventListener('change', () => {
      const preset = list.value === '' ? undefined : FACTORY_PRESETS[Number(list.value)];
      if (preset) {
        this.store.applyFx(cloneState(preset.state));
        toast(`Preset: ${preset.name}`);
      }
      list.value = '';
    });
  }
  readonly randomize = (): void => this.store.applyFx(randomState(freshSeed()));
  readonly openRewire = (): void => {
    if (!this.store.fxLayer) return toast('Importa una imagen para recablear sus efectos');
    this.rewire.open();
  };

  /** State → widgets. `full` = also rebuild things that would break a drag. */
  sync(full: boolean): void {
    this.stages.syncLeds();
    this.syncPairs();
    if (!full) {
      // Mid-drag (knob / slider in either view): move the other view's values, rebuild nothing.
      this.miniRewire.syncValues();
      if (this.rewire.isOpen) this.rewire.syncValues();
      return;
    }
    const g = this.store.fx;
    this.effect.set(g.effect);
    this.filter.set(g.filter);
    this.seed.value = String(g.seed);
    this.syncTargetName();
    this.stages.sync();
    this.miniRewire.sync();
    if (this.rewire.isOpen) this.rewire.sync();
  }
  /** Summary of the cables on the effects panel's button (the controls bar shows the mini chip itself). */
  private syncPairs(): void {
    const pairs = this.store.fx.cables.map((c) => findPair(c.a, c.b)!);
    byId('fx-pair-label').innerHTML = pairs.length
      ? pairs.map((p, i) => `<span style="color:${CABLE_COLORS[i % CABLE_COLORS.length]}">${p.a}+${p.b}</span>`).join('<i>·</i>')
      : '<span class="pair-off">SIN PUENTE</span>';
    byId('fx-pair-name').textContent = !pairs.length ? 'toca para recablear' : pairs.length === 1 ? pairs[0].name : `${pairs.length} cables`;
  }
  private syncTargetName(): void {
    const { doc } = this.store;
    const l = getLayer(doc, fxTargetId(doc));
    document.body.classList.toggle('no-fx-target', !l);
    const name = l ? l.name : 'sin imagen';
    byId('fx-target-name').textContent = name;
    byId('fx-panel-name').textContent = name;
    byId('fx-panel-name').title = l && !doc.active ? 'Ninguna capa seleccionada: se editan los efectos de la imagen principal' : name;
  }

  /**
   * Shows the current frame's values on the knobs (Deriva suave / Saltos), through the same
   * stateAtFrame the renderer uses. Display only: nothing is edited, nothing enters the history.
   * The knob being dragged keeps the user's value — that becomes the new base.
   */
  syncAnimated(): void {
    const fx = this.store.fxLayer?.fx;
    const { current, loopFrames } = this.playback.anim;
    if (!fx || current === undefined) {
      if (this.animated) this.showValues(this.store.fx);
      this.animated = false;
      return;
    }
    this.animated = true;
    this.showValues(stateAtFrame(fx, current, loopFrames, true, this.frameState));
  }
  private showValues(s: GlitchState): void {
    if (!this.effect.el.classList.contains('active')) this.effect.set(s.effect);
    if (!this.filter.el.classList.contains('active')) this.filter.set(s.filter);
    this.stages.showValues(s);
    this.miniRewire.syncValues(s);
    if (this.rewire.isOpen) this.rewire.syncValues(s);
  }
}
