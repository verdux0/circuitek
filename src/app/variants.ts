/** Variantes: eight thumbnails with variations of the current effects; a click applies one. */
import { cloneState, type GlitchState } from '../model';
import { variantOf } from '../presets';
import { freshSeed } from '../prng';
import { byId } from '../ui/dom';
import { toast } from '../ui/toast';
import type { DocumentStore } from './document';
import type { Preview } from './preview';

const COUNT = 8;

export class Variants {
  private readonly sheet = byId('variants');
  /** Bumped by every new round, so an older one stops drawing. */
  private round = 0;

  constructor(private readonly store: DocumentStore, private readonly preview: Preview) {
    byId('btn-variants').addEventListener('click', this.show);
    byId('btn-var-more').addEventListener('click', this.show);
    this.sheet.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === this.sheet || t.closest('[data-act="close"]')) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.sheet.hidden;
  }
  close(): void {
    this.sheet.hidden = true;
  }
  readonly show = async (): Promise<void> => {
    const { store } = this;
    if (store.isEmpty || !store.fxLayer) return toast('Importa una imagen primero');
    this.sheet.hidden = false;
    const round = ++this.round;
    const base = cloneState(store.fx);
    const states = Array.from({ length: COUNT }, () => variantOf(base, freshSeed() * 7919 + 13));
    const cells = states.map((s, i) => this.cell(s, i));
    byId('variant-grid').replaceChildren(...cells);
    for (let i = 0; i < states.length; i++) {
      const img = await this.preview.engine.renderThumb(store.withFx(states[i]));
      if (round !== this.round) return;
      const c = cells[i].querySelector('canvas')!;
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d')!.putImageData(img, 0, 0);
      cells[i].classList.remove('loading');
    }
  };
  private cell(s: GlitchState, i: number): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'variant loading';
    b.setAttribute('aria-label', `Variante ${i + 1}`);
    b.innerHTML = `<canvas></canvas><span>${s.cables.map((c) => `${c.a}+${c.b}`).join(' · ') || '—'}</span>`;
    b.addEventListener('click', () => {
      this.store.applyFx(cloneState(s));
      this.close();
    });
    return b;
  }
}
