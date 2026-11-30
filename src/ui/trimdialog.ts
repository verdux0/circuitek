/**
 * Imagen → Recortar vídeo…: preview, thumbnails with two handles (start / end) and a playhead.
 * The handles, the shaded range and the "loop back when playback leaves the range" behaviour are
 * adapted from Vtrim (https://github.com/MhdBssd/Vtrim, MIT, see THIRD-PARTY.md): from Vue and
 * mouse / touch events to plain DOM, Pointer Events and keyboard.
 */
import { drawStrip, moveTrim, trimVideo, type TrimRange, type TrimResult } from '../media/trim';
import { formatTime, spokenTime } from '../media/timing';
import { openWindow } from './window';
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

export function trimDialog(o: TrimDialogOptions): void {
  const D = o.duration;
  const ac = new AbortController();
  const url = URL.createObjectURL(o.blob);
  const body = document.createElement('div');
  // Clicks on the background keep the focus (and so the keyboard) inside the window.
  body.tabIndex = -1;
  body.innerHTML = `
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
  const q = <T extends HTMLElement>(s: string): T => body.querySelector<T>(s)!;
  const v = q<HTMLVideoElement>('.trim-video');
  const track = q('.trim-track');
  const head = q('.trim-head');
  const play = q<HTMLButtonElement>('[data-k="play"]');
  const ok = q<HTMLButtonElement>('.win-ok');
  const bar = q<HTMLProgressElement>('.trim-progress progress');
  const msg = q('.trim-progress span');
  const keys = ['start', 'end'] as const;
  type End = (typeof keys)[number];
  const handle = { start: q('.trim-handle[data-k="start"]'), end: q('.trim-handle[data-k="end"]') };
  const field = { start: q<HTMLInputElement>('[data-n="start"]'), end: q<HTMLInputElement>('[data-n="end"]') };
  const shade = { start: q('[data-side="start"]'), end: q('[data-side="end"]') };
  const pct = (t: number): string => `${Math.min(100, Math.max(0, (t / D) * 100))}%`;
  let range: TrimRange = { start: 0, end: D };
  let raf = 0;
  let busy = false;

  const paintHead = (): void => {
    head.style.left = pct(v.currentTime);
  };
  const paint = (): void => {
    for (const k of keys) {
      handle[k].style.left = pct(range[k]);
      handle[k].setAttribute('aria-valuemax', D.toFixed(2));
      handle[k].setAttribute('aria-valuenow', range[k].toFixed(2));
      handle[k].setAttribute('aria-valuetext', spokenTime(range[k]));
      field[k].value = range[k].toFixed(2);
    }
    shade.start.style.width = pct(range.start);
    shade.end.style.width = pct(D - range.end);
    q('.trim-info').textContent = `Duración: ${formatTime(range.end - range.start)} de ${formatTime(D)}`;
    ok.disabled = busy || range.end - range.start >= D - 1e-3;
  };
  const seek = (t: number): void => {
    v.currentTime = Math.min(Math.max(0, D - END_GAP), Math.max(0, t));
  };
  const move = (k: End, t: number): void => {
    if (busy) return;
    v.pause();
    range = moveTrim(range, k, t, D);
    // The end is exclusive: show the last frame that stays.
    seek(k === 'start' ? range.start : Math.max(range.start, range.end - END_GAP));
    paint();
  };

  /* ---- preview: plays only the range, in a loop (Vtrim's "play-overflow") ---- */
  const tick = (): void => {
    if (!v.seeking && (v.currentTime >= range.end || v.currentTime < range.start - 0.05)) seek(range.start);
    paintHead();
    raf = requestAnimationFrame(tick);
  };
  const toggle = (): void => {
    if (busy) return;
    if (!v.paused) return v.pause();
    if (v.currentTime < range.start || v.currentTime >= range.end - END_GAP * 2) seek(range.start);
    void v.play().catch(() => {});
  };
  v.addEventListener('play', () => {
    play.innerHTML = ico('pause');
    cancelAnimationFrame(raf);
    tick();
  });
  v.addEventListener('pause', () => {
    play.innerHTML = ico('play');
    cancelAnimationFrame(raf);
  });
  // The range reaches the very end of the file: wrap there too.
  v.addEventListener('ended', () => {
    seek(range.start);
    void v.play().catch(() => {});
  });
  v.addEventListener('seeked', paintHead);
  v.addEventListener('loadedmetadata', () => seek(o.time), { once: true });
  v.addEventListener('click', toggle);
  play.addEventListener('click', toggle);
  v.muted = o.muted;
  v.volume = o.volume;
  v.src = url;

  /* ---- pointer: handles move the ends, anywhere else moves the playhead ---- */
  let drag: End | 'seek' | null = null;
  const timeAt = (e: PointerEvent): number => {
    const b = track.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * D;
  };
  const onMove = (e: PointerEvent): void => {
    if (!drag) return;
    if (drag === 'seek') seek(timeAt(e));
    else move(drag, timeAt(e));
  };
  track.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0) return;
    e.preventDefault();
    const h = (e.target as HTMLElement).closest<HTMLElement>('.trim-handle');
    drag = (h?.dataset.k as End | undefined) ?? 'seek';
    (h ?? body).focus({ preventScroll: true });
    track.setPointerCapture(e.pointerId);
    if (!h) onMove(e);
  });
  track.addEventListener('pointermove', onMove);
  const endDrag = (): void => {
    drag = null;
  };
  track.addEventListener('pointerup', endDrag);
  track.addEventListener('pointercancel', endDrag);

  /* ---- keyboard ---- */
  for (const k of keys) {
    handle[k].addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 1 : 1 / (o.fps || 30);
      const to: Record<string, number> = {
        ArrowLeft: range[k] - step, ArrowDown: range[k] - step, ArrowRight: range[k] + step, ArrowUp: range[k] + step,
        PageDown: range[k] - 1, PageUp: range[k] + 1, Home: 0, End: D,
      };
      if (!(e.key in to)) return;
      e.preventDefault();
      move(k, to[e.key]);
    });
    field[k].addEventListener('change', () => move(k, field[k].valueAsNumber));
  }
  body.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || (e.target as HTMLElement).closest('button, input')) return;
    e.preventDefault();
    toggle();
  });

  /* ---- cut ---- */
  const setBusy = (on: boolean): void => {
    busy = on;
    for (const k of keys) field[k].disabled = on;
    play.disabled = on;
    paint();
  };
  ok.addEventListener('click', async () => {
    v.pause();
    setBusy(true);
    bar.value = 0;
    q('.trim-progress').hidden = false;
    msg.textContent = 'Recortando…';
    try {
      const r = await trimVideo(o.blob, range, D, (f) => (bar.value = f), ac.signal);
      await o.apply(r);
      win.close();
    } catch (err) {
      if (ac.signal.aborted) return;
      msg.textContent = `No se pudo recortar: ${(err as Error).message}`;
      setBusy(false);
    }
  });

  const win = openWindow({
    title: 'Recortar vídeo',
    body,
    className: 'win-trim',
    onClose: () => {
      ac.abort();
      cancelAnimationFrame(raf);
      v.pause();
      v.removeAttribute('src');
      v.load();
      URL.revokeObjectURL(url);
    },
  });
  paint();
  handle.start.focus({ preventScroll: true });
  // Thumbnails are only a help: without them (codec that cannot be decoded) the bar still works.
  drawStrip(o.blob, D, q<HTMLCanvasElement>('.trim-strip'), THUMBS, ac.signal).catch(() => {});
}
