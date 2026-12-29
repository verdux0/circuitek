/**
 * «Estilo de capa» (Photoshop / Photopea model): a list of effects with their checkbox on the
 * left, the settings of the selected effect on the right. The dialog edits its own copy of the
 * style; with «Previsualizar» every change shows live on the canvas, without it the canvas keeps
 * the style the layer had. «Aceptar» commits the whole visit as ONE undo step, «Cancelar» / Esc / ×
 * puts the style back as it was. On phones the window is a bottom sheet (CSS).
 *
 * Global light: in a shadow with «Usar luz global», the angle edited is the document's light, so
 * every effect of every layer that uses it turns too.
 */
import { BLENDS, type Blend } from '../blend';
import { getLayer, type DocState } from '../doc';
import {
  CONTOURS, DEFAULT_LIGHT, EFFECTS, STYLE_PRESETS, cloneStyle, defaultStyle, scaleStyle, type EffectKey, type FxBase, type GlobalLight, type GlowFx, type InnerGlowFx,
  type LayerStyle, type ShadowFx,
} from '../layerstyle';
import { SliderRow } from './slider';
import { openWindow, type WindowHandle } from './window';
import { escapeHtml } from './dom';

export interface StyleHost {
  doc(): DocState;
  /** Puts a style and light in the document, without an undo step yet. */
  show(id: string, look: Look): void;
  /** Ends the visit: one undo step if what is shown differs from the start. */
  finish(): void;
}

/** What the dialog edits: the layer's style (none = never had one) and the document's light. */
export interface Look {
  style?: LayerStyle;
  light?: GlobalLight;
}
export const cloneLook = ({ style, light }: Look): Look => ({ style: style && cloneStyle(style), light: light && { ...light } });

/** Any of the four effects, seen with every setting some of them have. */
type AnyFx = ShadowFx & GlowFx & InnerGlowFx & { knockout?: boolean };

export class StyleDialog {
  private win: WindowHandle | null = null;
  private id = '';
  private sel: EffectKey = 'dropShadow';
  private list!: HTMLElement;
  private settings!: HTMLElement;
  private enabled!: HTMLInputElement;
  /** The look when the dialog opened, and the one being edited. */
  private before: Look = {};
  private draft: Look = {};
  private preview = true;

  constructor(private host: StyleHost) {}

  get isOpen(): boolean {
    return this.win !== null;
  }

  /** Opens the dialog on layer `id`, on effect `focus` (default: the first one in use, else drop shadow). */
  open(id: string, focus?: EffectKey): void {
    const d = this.host.doc();
    const l = getLayer(d, id);
    if (!l || this.win) return;
    this.id = id;
    this.before = cloneLook({ style: l.style, light: d.light });
    this.draft = cloneLook(this.before);
    this.preview = true;
    const s = this.style();
    this.sel = focus ?? EFFECTS.find((e) => s[e.key].on)?.key ?? 'dropShadow';
    const body = document.createElement('div');
    body.className = 'st';
    body.innerHTML = `
      <div class="st-grid">
        <nav class="st-list" aria-label="Efectos">
          <label class="st-preset"><span>Estilo predefinido</span>
            <select class="st-presets" aria-label="Aplicar un estilo predefinido">
              <option value="">Elegir…</option>
              ${STYLE_PRESETS.map((p, i) => `<option value="${i}">${escapeHtml(p.name)}</option>`).join('')}
            </select>
          </label>
          <div class="st-items" role="listbox" aria-label="Efectos de la capa"></div>
        </nav>
        <section class="st-settings" aria-live="polite"></section>
      </div>
      <div class="st-foot">
        <label class="st-chk" title="Muestra los cambios en el lienzo. Sin marcar, la capa se ve como estaba hasta que aceptes"><input type="checkbox" class="st-preview" checked /> Previsualizar</label>
        <label class="st-chk"><input type="checkbox" class="st-enabled" /> Mostrar efectos</label>
        <span class="st-scale">
          <label for="st-scale-v">Escalar efectos</label>
          <input id="st-scale-v" type="number" min="1" max="1000" step="1" value="100" aria-label="Escalar efectos (%)" /> %
          <button type="button" class="hw-btn hw-btn-sm st-scale-go">Escalar</button>
        </span>
        <button type="button" class="hw-btn hw-btn-sm st-clear" title="Quita todos los efectos de la capa">Borrar estilo</button>
        <span class="st-end">
          <button type="button" class="hw-btn st-cancel">Cancelar</button>
          <button type="button" class="hw-btn accent st-ok">Aceptar</button>
        </span>
      </div>`;
    this.list = body.querySelector('.st-items')!;
    this.settings = body.querySelector('.st-settings')!;
    this.enabled = body.querySelector('.st-enabled')!;
    let committed = false;
    this.win = openWindow({
      // Static title: openWindow writes it as HTML; the layer name is set below as text.
      title: 'Estilo de capa',
      body,
      className: 'win-style',
      movable: true,
      onClose: () => {
        this.win = null;
        this.host.show(this.id, committed ? this.draft : this.before);
        this.host.finish();
      },
    });
    // The title is set as text: the layer name may come from a file name or a project file.
    const h2 = this.win.el.querySelector('h2');
    if (h2) h2.textContent = `Estilo de capa · ${l.name}`;
    body.querySelector('.st-ok')!.addEventListener('click', () => {
      committed = true;
      this.win?.close();
    });
    body.querySelector('.st-cancel')!.addEventListener('click', () => this.win?.close());
    body.querySelector<HTMLSelectElement>('.st-presets')!.addEventListener('change', (e) => {
      const sel = e.target as HTMLSelectElement;
      const p = STYLE_PRESETS[Number(sel.value)];
      sel.value = '';
      if (!p) return;
      this.edit((st) => Object.assign(st, cloneStyle(p.style)));
      this.sel = EFFECTS.find((x) => p.style[x.key].on)?.key ?? this.sel;
      this.render();
    });
    body.querySelector<HTMLInputElement>('.st-preview')!.addEventListener('change', (e) => {
      this.preview = (e.target as HTMLInputElement).checked;
      this.host.show(this.id, this.preview ? this.draft : this.before);
    });
    this.enabled.addEventListener('change', () => this.edit((st) => (st.enabled = this.enabled.checked)));
    body.querySelector('.st-scale-go')!.addEventListener('click', () => {
      const k = Number(body.querySelector<HTMLInputElement>('#st-scale-v')!.value) / 100;
      if (!(k > 0)) return;
      this.edit((st) => Object.assign(st, scaleStyle(st, k)));
      this.render();
    });
    body.querySelector('.st-clear')!.addEventListener('click', () => {
      this.edit((st) => Object.assign(st, defaultStyle()));
      this.render();
    });
    this.render();
  }

  private style(): LayerStyle {
    return this.draft.style ?? defaultStyle();
  }

  private edit(fn: (s: LayerStyle, look: Look) => void): void {
    fn((this.draft.style ??= defaultStyle()), this.draft);
    if (this.preview) this.host.show(this.id, this.draft);
    this.renderList();
  }

  private render(): void {
    this.renderList();
    this.renderSettings();
  }

  /** Left column: one row per effect, checkbox + name (the selected one highlighted). */
  private renderList(): void {
    const s = this.style();
    this.enabled.checked = s.enabled;
    this.list.replaceChildren(
      ...EFFECTS.map((e) => {
        const row = document.createElement('div');
        row.className = `st-item${e.key === this.sel ? ' sel' : ''}`;
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(e.key === this.sel));
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = s[e.key].on;
        cb.setAttribute('aria-label', `Activar ${e.label}`);
        cb.addEventListener('change', () => {
          this.edit((st) => {
            st[e.key].on = cb.checked;
            if (cb.checked) st[e.key].hidden = false;
          });
          if (cb.checked && this.sel !== e.key) {
            this.sel = e.key;
            this.render();
          }
        });
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'st-name';
        b.textContent = e.label;
        b.addEventListener('click', () => {
          this.sel = e.key;
          this.render();
          (this.settings.querySelector('input, select') as HTMLElement | null)?.focus();
        });
        row.append(cb, b);
        return row;
      }),
    );
  }

  /** Right column: the settings of the selected effect. */
  private renderSettings(): void {
    const meta = EFFECTS.find((e) => e.key === this.sel)!;
    const style = this.style();
    const h = document.createElement('h3');
    h.textContent = meta.label;
    this.settings.replaceChildren(h);
    if (this.sel === 'dropShadow' || this.sel === 'innerShadow') this.renderShadow(style[this.sel], !meta.outer);
    else this.renderGlow(style[this.sel], !meta.outer);
    if (this.sel === 'dropShadow') fields(this.settings).check('La capa recorta la sombra', style.dropShadow.knockout, (on) => this.set((f) => (f.knockout = on)));
  }
  /** Changes the selected effect (which also turns it on). */
  private set(fn: (f: AnyFx, look: Look) => void): void {
    this.edit((st, look) => {
      const fx = st[this.sel] as AnyFx;
      fx.on = true;
      fn(fx, look);
    });
  }
  private renderBlend(fx: FxBase): void {
    fields(this.settings).select('Modo de fusión', BLENDS.map(([v, t]) => [v, t]), fx.blend, (v) => this.set((f) => (f.blend = v as Blend)));
  }
  private renderOpacity(fx: FxBase): void {
    fields(this.settings).slider('Opacidad', 0, 100, fx.opacity, defaultStyle()[this.sel].opacity, ' %', (v) => this.set((f) => (f.opacity = v)));
  }
  private renderNoise(fx: FxBase): void {
    fields(this.settings).slider('Ruido', 0, 100, fx.noise, 0, ' %', (v) => this.set((f) => (f.noise = v)));
  }
  private renderContour(fx: FxBase): void {
    fields(this.settings).select('Contorno', CONTOURS.map(([v, t]) => [v, t]), fx.contour, (v) => this.set((f) => (f.contour = v as FxBase['contour'])));
  }

  private renderShadow(fx: ShadowFx, inner: boolean): void {
    const { slider, color, check } = fields(this.settings);
    this.renderBlend(fx);
    color('Color', fx.color, (v) => this.set((f) => (f.color = v)));
    this.renderOpacity(fx);
    const light = this.draft.light?.angle ?? DEFAULT_LIGHT;
    slider(fx.useGlobal ? 'Ángulo (luz global)' : 'Ángulo', -180, 180, fx.useGlobal ? light : fx.angle, DEFAULT_LIGHT, '°', (v) =>
      this.set((f, look) => {
        // With global light the document's light turns: every effect that uses it follows.
        if (f.useGlobal) look.light = { angle: v };
        else f.angle = v;
      }),
      'Dirección de la luz: la sombra cae hacia el lado contrario.');
    check('Usar luz global', fx.useGlobal, (on) => {
      this.set((f, look) => {
        // Switching keeps the shadow where it is: the angle it had becomes the new one.
        if (on) f.angle = look.light?.angle ?? DEFAULT_LIGHT;
        f.useGlobal = on;
      });
      this.renderSettings();
    });
    slider('Distancia', 0, 300, fx.distance, 5, ' px', (v) => this.set((f) => (f.distance = v)));
    slider(inner ? 'Contracción' : 'Expansión', 0, 100, fx.spread, 0, ' %', (v) => this.set((f) => (f.spread = v)), inner ? 'Endurece el borde hacia dentro antes del desenfoque.' : 'Ensancha el borde antes del desenfoque.');
    slider('Tamaño', 0, 250, fx.size, 5, ' px', (v) => this.set((f) => (f.size = v)), 'Radio del desenfoque.');
    this.renderContour(fx);
    this.renderNoise(fx);
  }
  private renderGlow(fx: GlowFx | InnerGlowFx, inner: boolean): void {
    const { slider, select, color } = fields(this.settings);
    this.renderBlend(fx);
    this.renderOpacity(fx);
    this.renderNoise(fx);
    select('Relleno', [['color', 'Color'], ['gradient', 'Degradado']], fx.fill, (v) => {
      this.set((f) => (f.fill = v as GlowFx['fill']));
      this.renderSettings();
    });
    color(fx.fill === 'gradient' ? 'Color (borde)' : 'Color', fx.color, (v) => this.set((f) => (f.color = v)));
    if (fx.fill === 'gradient') color('Color (final)', fx.color2, (v) => this.set((f) => (f.color2 = v)));
    select('Técnica', [['softer', 'Suave'], ['precise', 'Precisa']], fx.technique, (v) => this.set((f) => (f.technique = v as GlowFx['technique'])));
    if ('source' in fx) select('Origen', [['edge', 'Borde'], ['center', 'Centro']], fx.source, (v) => this.set((f) => (f.source = v as InnerGlowFx['source'])));
    slider(inner ? 'Contracción' : 'Expansión', 0, 100, fx.spread, 0, ' %', (v) => this.set((f) => (f.spread = v)));
    slider('Tamaño', 0, 250, fx.size, 5, ' px', (v) => this.set((f) => (f.size = v)));
    this.renderContour(fx);
    slider('Rango', 1, 100, fx.range, 50, ' %', (v) => this.set((f) => (f.range = v)), 'Qué parte del resplandor moldea el contorno.');
  }
}

/** Builders of labelled controls, each added at the end of `box`. */
function fields(box: HTMLElement) {
  const labelled = (label: string, control: HTMLElement): void => {
    const l = document.createElement('label');
    l.className = 'st-field';
    const sp = document.createElement('span');
    sp.textContent = label;
    l.append(sp, control);
    box.append(l);
  };
  return {
    slider(label: string, min: number, max: number, value: number, def: number, unit: string, apply: (v: number) => void, info?: string): void {
      box.append(new SliderRow({ label, min, max, value, def, size: 'sm', info, format: (v) => `${v}${unit}`, onInput: apply, onChange: apply }).el);
    },
    select(label: string, opts: [string, string][], value: string, apply: (v: string) => void): void {
      const sel = document.createElement('select');
      sel.innerHTML = opts.map(([v, t]) => `<option value="${escapeHtml(v)}">${escapeHtml(t)}</option>`).join('');
      sel.value = value;
      sel.addEventListener('change', () => apply(sel.value));
      labelled(label, sel);
    },
    color(label: string, value: string, apply: (v: string) => void): void {
      const inp = document.createElement('input');
      inp.type = 'color';
      inp.value = value;
      inp.addEventListener('input', () => apply(inp.value));
      labelled(label, inp);
    },
    check(label: string, value: boolean, apply: (v: boolean) => void): void {
      const l = document.createElement('label');
      l.className = 'st-chk';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.checked = value;
      inp.addEventListener('change', () => apply(inp.checked));
      l.append(inp, ` ${label}`);
      box.append(l);
    },
  };
}
