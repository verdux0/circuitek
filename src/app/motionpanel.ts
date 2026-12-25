/** «Movimiento»: how the effects of the active layer move over time. */
import { fxTargetId, getLayer } from '../doc';
import { MOTION_FPS, MOTION_SECONDS, motionFrames, type GlitchState, type MotionMode } from '../model';
import { byId } from '../ui/dom';
import { SliderRow } from '../ui/slider';
import type { DocumentStore } from './document';

type Motion = GlitchState['motion'];

export class MotionPanel {
  private readonly box = byId('motion-box');
  private readonly mode = byId<HTMLSelectElement>('mo-mode');
  private readonly seconds = byId<HTMLSelectElement>('mo-seconds');
  private readonly fps = byId<HTMLSelectElement>('mo-fps');
  private readonly hint = byId('mo-hint');
  private readonly targets = byId('mo-targets');
  private readonly intensity: SliderRow;
  private readonly speed: SliderRow;

  constructor(private readonly store: DocumentStore) {
    this.seconds.innerHTML = MOTION_SECONDS.map((v) => `<option value="${v}">${v} s</option>`).join('');
    this.fps.innerHTML = MOTION_FPS.map((v) => `<option value="${v}">${String(v).replace('.', ',')} fps</option>`).join('');
    this.intensity = this.slider('intensity', 'INTENSIDAD', 'Cuánto se alejan los parámetros de su valor base.');
    this.speed = this.slider('speed', 'VELOCIDAD', 'Deriva: ciclos por bucle (1 a 4). Saltos: cada cuántos fotogramas saltan (12 a 2).');
    this.mode.addEventListener('change', () => this.edit((m) => { m.mode = this.mode.value as MotionMode; }));
    this.seconds.addEventListener('change', () => this.edit((m) => { m.seconds = Number(this.seconds.value); }));
    this.fps.addEventListener('change', () => this.edit((m) => { m.fps = Number(this.fps.value); }));
    this.targets.addEventListener('change', (e) => {
      const box = e.target as HTMLInputElement;
      const t = box.dataset.target as keyof Motion['targets'] | undefined;
      if (t) this.edit((m) => { m.targets[t] = box.checked; });
    });
  }
  private edit(fn: (m: Motion) => void): void {
    this.store.edit((s) => fn(s.motion), 'once');
  }
  private slider(key: 'intensity' | 'speed', label: string, info: string): SliderRow {
    const { store } = this;
    const row = new SliderRow({
      label, min: 0, max: 100, def: 50, value: 50, size: 'sm', format: (v) => `${v}%`, info,
      onInput: (v) => store.edit((s) => { s.motion[key] = v; }, 'live'),
      onChange: () => store.edit(() => {}, 'end'),
    });
    byId(`mo-${key}`).append(row.el);
    return row;
  }

  /** Panel ← state of the layer the effects editor targets. */
  sync(): void {
    const { doc } = this.store;
    const m = getLayer(doc, fxTargetId(doc))?.fx?.motion;
    this.box.hidden = !m;
    if (!m) return;
    this.mode.value = m.mode;
    this.seconds.value = String(m.seconds);
    this.fps.value = String(m.fps);
    this.intensity.set(m.intensity);
    this.speed.set(m.speed);
    for (const cb of this.targets.querySelectorAll<HTMLInputElement>('input[data-target]')) cb.checked = m.targets[cb.dataset.target as keyof Motion['targets']];
    const flicker = m.mode === 'flicker';
    this.speed.el.classList.toggle('mo-unused', flicker);
    this.hint.textContent = flicker
      ? `Parpadeo: cambia el ruido y los parámetros marcados tiemblan en cada fotograma (Intensidad 0 = solo el ruido). ${motionFrames(m)} fotogramas por bucle.`
      : `${motionFrames(m)} fotogramas por bucle. Los controles se mueven solos mientras suena; si mueves uno, ese valor pasa a ser la base.`;
  }
}
