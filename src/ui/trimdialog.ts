/**
 * Imagen → Recortar vídeo…: preview, thumbnails with two handles (start / end) and a playhead.
 * The handles, the shaded range and the "loop back when playback leaves the range" behaviour are
 * adapted from Vtrim (https://github.com/MhdBssd/Vtrim, MIT, see THIRD-PARTY.md): from Vue and
 * mouse / touch events to plain DOM, Pointer Events and keyboard.
 */
import { drawStrip, moveTrim, trimVideo, type TrimRange, type TrimResult } from '../media/trim';
import { formatTime, spokenTime } from '../media/timing';
import { openWindow, type WindowHandle } from './window';
import { ico } from './icons';

const THUMBS = 10;
const END_GAP = 0.02;

export interface TrimDialogOptions {
  blob: Blob;
  duration: number;
  fps: number;
  /** Where the preview starts (s). */
  time: number;
  muted: boolean;
  volume: number;
  /** Puts the cut video in the document; rejects if it cannot be opened. */
  apply(r: TrimResult): Promise<void>;
}

const ENDS = ['start', 'end'] as const;
type End = (typeof ENDS)[number];

const MARKUP = `
    <video class="trim-video" playsinline preload="auto"></video>
    <div class="trim-track">
      <canvas class="trim-strip" width="1200" height="96" aria-hidden="true"></canvas>
      <div class="trim-shade" data-side="start"></div>
      <div class="trim-shade" data-side="end"></div>
      <div class="trim-head"></div>
      <div class="trim-handle" data-k="start" role="slider" tabindex="0" aria-label="Inicio" aria-valuemin="0"></div>
      <div class="trim-handle" data-k="end" role="slider" tabindex="0" aria-label="Fin" aria-valuemin="0"></div>
    </div>
    <div class="win-row">
      <button type="button" class="hw-btn icon" data-k="play" title="Reproducir el recorte (Espacio)" aria-label="Reproducir el recorte">${ico('play')}</button>
      <label class="win-field"><span>Inicio:</span><input type="number" data-n="start" min="0" step="any" inputmode="decimal"><span class="win-unit">s</span></label>
      <label class="win-field"><span>Fin:</span><input type="number" data-n="end" min="0" step="any" inputmode="decimal"><span class="win-unit">s</span></label>
      <span class="win-unit trim-info"></span>
    </div>
    <div class="trim-progress" hidden><progress max="1" value="0" aria-label="Progreso"></progress> <span aria-live="polite"></span></div>
    <button type="button" class="hw-btn accent win-ok">Recortar</button>`;

export function trimDialog(o: TrimDialogOptions): void {
  new TrimDialog(o);
}

class TrimDialog {
  private readonly body = document.createElement('div');
  private readonly video: HTMLVideoElement;
  private readonly track: HTMLElement;
  private readonly head: HTMLElement;
  private readonly play: HTMLButtonElement;
  private readonly ok: HTMLButtonElement;
  private readonly handle: Record<End, HTMLElement>;
  private readonly field: Record<End, HTMLInputElement>;
  private readonly shade: Record<End, HTMLElement>;
  private readonly win: WindowHandle;
  private readonly abort = new AbortController();
  private range: TrimRange;
  /** Animation frame that follows the playhead. */
  private raf = 0;
  /** The video is being cut. */
  private busy = false;

  constructor(private readonly o: TrimDialogOptions) {
    const { body } = this;
    // Clicks on the background keep the focus (and so the keyboard) inside the window.
    body.tabIndex = -1;
    body.innerHTML = MARKUP;
    this.video = this.find<HTMLVideoElement>('.trim-video');
    this.track = this.find('.trim-track');
    this.head = this.find('.trim-head');
    this.play = this.find<HTMLButtonElement>('[data-k="play"]');
    this.ok = this.find<HTMLButtonElement>('.win-ok');
    this.handle = { start: this.find('.trim-handle[data-k="start"]'), end: this.find('.trim-handle[data-k="end"]') };
    this.field = { start: this.find<HTMLInputElement>('[data-n="start"]'), end: this.find<HTMLInputElement>('[data-n="end"]') };
    this.shade = { start: this.find('[data-side="start"]'), end: this.find('[data-side="end"]') };
    this.range = { start: 0, end: o.duration };
    const url = URL.createObjectURL(o.blob);
    this.initPreview(url);
    this.initPointer();
    this.initKeyboard();
    this.ok.addEventListener('click', () => void this.cut());
    this.win = openWindow({ title: 'Recortar vídeo', body, className: 'win-trim', onClose: () => this.dispose(url) });
    this.paint();
    this.handle.start.focus({ preventScroll: true });
    // Thumbnails are only a help: without them (codec that cannot be decoded) the bar still works.
    drawStrip(o.blob, o.duration, this.find<HTMLCanvasElement>('.trim-strip'), THUMBS, this.abort.signal).catch(() => {});
  }
  private find<T extends HTMLElement>(selector: string): T {
    return this.body.querySelector<T>(selector)!;
  }
  private dispose(url: string): void {
    this.abort.abort();
    cancelAnimationFrame(this.raf);
    this.video.pause();
    this.video.removeAttribute('src');
    this.video.load();
    URL.revokeObjectURL(url);
  }

  /* ---- drawing ---- */
  /** Position of a time on the track. */
  private percent(t: number): string {
    return `${Math.min(100, Math.max(0, (t / this.o.duration) * 100))}%`;
  }
  private paintHead(): void {
    this.head.style.left = this.percent(this.video.currentTime);
  }
  private paint(): void {
    const { range } = this;
    const D = this.o.duration;
    for (const k of ENDS) {
      this.handle[k].style.left = this.percent(range[k]);
      this.handle[k].setAttribute('aria-valuemax', D.toFixed(2));
      this.handle[k].setAttribute('aria-valuenow', range[k].toFixed(2));
      this.handle[k].setAttribute('aria-valuetext', spokenTime(range[k]));
      this.field[k].value = range[k].toFixed(2);
    }
    this.shade.start.style.width = this.percent(range.start);
    this.shade.end.style.width = this.percent(D - range.end);
    this.find('.trim-info').textContent = `Duración: ${formatTime(range.end - range.start)} de ${formatTime(D)}`;
    this.ok.disabled = this.busy || range.end - range.start >= D - 1e-3;
  }

  /* ---- moving ---- */
  private seek(t: number): void {
    this.video.currentTime = Math.min(Math.max(0, this.o.duration - END_GAP), Math.max(0, t));
  }
  private move(k: End, t: number): void {
    if (this.busy) return;
    this.video.pause();
    this.range = moveTrim(this.range, k, t, this.o.duration);
    // The end is exclusive: show the last frame that stays.
    this.seek(k === 'start' ? this.range.start : Math.max(this.range.start, this.range.end - END_GAP));
    this.paint();
  }

  /* ---- preview: plays only the range, in a loop (Vtrim's "play-overflow") ---- */
  private initPreview(url: string): void {
    const v = this.video;
    const tick = (): void => {
      if (!v.seeking && (v.currentTime >= this.range.end || v.currentTime < this.range.start - 0.05)) this.seek(this.range.start);
      this.paintHead();
      this.raf = requestAnimationFrame(tick);
    };
    v.addEventListener('play', () => {
      this.play.innerHTML = ico('pause');
      cancelAnimationFrame(this.raf);
      tick();
    });
    v.addEventListener('pause', () => {
      this.play.innerHTML = ico('play');
      cancelAnimationFrame(this.raf);
    });
    // The range reaches the very end of the file: wrap there too.
    v.addEventListener('ended', () => {
      this.seek(this.range.start);
      void v.play().catch(() => {});
    });
    v.addEventListener('seeked', () => this.paintHead());
    v.addEventListener('loadedmetadata', () => this.seek(this.o.time), { once: true });
    v.addEventListener('click', () => this.toggle());
    this.play.addEventListener('click', () => this.toggle());
    v.muted = this.o.muted;
    v.volume = this.o.volume;
    v.src = url;
  }
  private toggle(): void {
    const v = this.video;
    if (this.busy) return;
    if (!v.paused) return v.pause();
    if (v.currentTime < this.range.start || v.currentTime >= this.range.end - END_GAP * 2) this.seek(this.range.start);
    void v.play().catch(() => {});
  }

  /* ---- pointer: handles move the ends, anywhere else moves the playhead ---- */
  private initPointer(): void {
    const { track } = this;
    let drag: End | 'seek' | null = null;
    const timeAt = (e: PointerEvent): number => {
      const b = track.getBoundingClientRect();
      return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * this.o.duration;
    };
    const onMove = (e: PointerEvent): void => {
      if (!drag) return;
      if (drag === 'seek') this.seek(timeAt(e));
      else this.move(drag, timeAt(e));
    };
    track.addEventListener('pointerdown', (e) => {
      if (this.busy || e.button !== 0) return;
      e.preventDefault();
      const h = (e.target as HTMLElement).closest<HTMLElement>('.trim-handle');
      drag = (h?.dataset.k as End | undefined) ?? 'seek';
      (h ?? this.body).focus({ preventScroll: true });
      track.setPointerCapture(e.pointerId);
      if (!h) onMove(e);
    });
    track.addEventListener('pointermove', onMove);
    const endDrag = (): void => {
      drag = null;
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
  }

  private initKeyboard(): void {
    for (const k of ENDS) {
      this.handle[k].addEventListener('keydown', (e) => {
        const at = this.range[k];
        const step = e.shiftKey ? 1 : 1 / (this.o.fps || 30);
        const to: Record<string, number> = {
          ArrowLeft: at - step, ArrowDown: at - step, ArrowRight: at + step, ArrowUp: at + step,
          PageDown: at - 1, PageUp: at + 1, Home: 0, End: this.o.duration,
        };
        if (!(e.key in to)) return;
        e.preventDefault();
        this.move(k, to[e.key]);
      });
      this.field[k].addEventListener('change', () => this.move(k, this.field[k].valueAsNumber));
    }
    this.body.addEventListener('keydown', (e) => {
      if (e.key !== ' ' || (e.target as HTMLElement).closest('button, input')) return;
      e.preventDefault();
      this.toggle();
    });
  }

  /* ---- cut ---- */
  private setBusy(on: boolean): void {
    this.busy = on;
    for (const k of ENDS) this.field[k].disabled = on;
    this.play.disabled = on;
    this.paint();
  }
  private async cut(): Promise<void> {
    const { signal } = this.abort;
    const bar = this.find<HTMLProgressElement>('.trim-progress progress');
    const msg = this.find('.trim-progress span');
    this.video.pause();
    this.setBusy(true);
    bar.value = 0;
    this.find('.trim-progress').hidden = false;
    msg.textContent = 'Recortando…';
    try {
      await this.o.apply(await trimVideo(this.o.blob, this.range, this.o.duration, (f) => (bar.value = f), signal));
      this.win.close();
    } catch (err) {
      if (signal.aborted) return;
      msg.textContent = `No se pudo recortar: ${(err as Error).message}`;
      this.setBusy(false);
    }
  }
}
