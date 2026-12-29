/**
 * Floating window inside the page (Photopea-style dialog): title bar with the title on the
 * left and × on the right, body below. Modal: the page behind is dimmed and inert to clicks.
 * Esc or × closes; focus moves into the window and returns where it was on close.
 *
 * `movable`: for windows whose result shows on the canvas. It is dragged by its title bar, the page
 * is not dimmed, and a click outside does not close it (it would throw the changes away).
 */
import { ico } from './icons';

export interface WindowHandle {
  el: HTMLElement;
  body: HTMLElement;
  close(): void;
}

let seq = 0;

/** Pixels of a moved window that always stay on screen, to be able to drag it back. */
const MIN_VISIBLE = 96;

/** Lets `win` be dragged by `bar`. Returns the function that stops it. */
function makeMovable(win: HTMLElement, bar: HTMLElement): () => void {
  /** Pointer position inside the window while dragging. */
  let grab: { x: number; y: number } | null = null;
  const place = (left: number, top: number): void => {
    const w = win.offsetWidth;
    // As wide as the screen (phones): it only goes up and down.
    const x = w >= innerWidth ? 0 : Math.min(innerWidth - MIN_VISIBLE, Math.max(MIN_VISIBLE - w, left));
    const y = Math.max(0, Math.min(innerHeight - bar.offsetHeight, top));
    Object.assign(win.style, { position: 'fixed', left: `${x}px`, top: `${y}px` });
  };
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    const r = win.getBoundingClientRect();
    grab = { x: e.clientX - r.left, y: e.clientY - r.top };
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener('pointermove', (e) => {
    if (grab) place(e.clientX - grab.x, e.clientY - grab.y);
  });
  bar.addEventListener('lostpointercapture', () => (grab = null));
  const onResize = (): void => {
    if (win.style.position) place(win.offsetLeft, win.offsetTop);
  };
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}

export function openWindow(opts: { title: string; body: HTMLElement; className?: string; movable?: boolean; onClose?: () => void }): WindowHandle {
  const back = document.createElement('div');
  back.className = `win-backdrop${opts.movable ? ' win-movable' : ''}`;
  const id = `win-title-${++seq}`;
  back.innerHTML = `
    <section class="win ${opts.className ?? ''}" role="dialog" aria-modal="true" aria-labelledby="${id}">
      <header class="win-title">
        <h2 id="${id}">${opts.title}</h2>
        <button type="button" class="win-close" aria-label="Cerrar" title="Cerrar (Esc)">${ico('close')}</button>
      </header>
    </section>`;
  const win = back.querySelector<HTMLElement>('.win')!;
  opts.body.classList.add('win-body');
  win.append(opts.body);
  const restore = document.activeElement as HTMLElement | null;
  const stopMoving = opts.movable ? makeMovable(win, win.querySelector<HTMLElement>('.win-title')!) : null;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    stopMoving?.();
    back.remove();
    opts.onClose?.();
    if (restore?.isConnected) restore.focus({ preventScroll: true });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab' || !win.contains(e.target as Node)) return;
    // Keep Tab inside the window.
    const f = [...win.querySelectorAll<HTMLElement>('button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.hasAttribute('disabled') && x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  back.querySelector('.win-close')!.addEventListener('click', close);
  back.addEventListener('pointerdown', (e) => {
    if (e.target === back && !opts.movable) close();
  });
  document.addEventListener('keydown', onKey, true);
  // The window owns the keyboard: its own controls get the key, editor shortcuts do not.
  back.addEventListener('keydown', (e) => e.stopPropagation());
  document.body.append(back);
  (win.querySelector<HTMLElement>('input, select, button:not(.win-close)') ?? win.querySelector<HTMLElement>('.win-close'))?.focus();
  return { el: win, body: opts.body, close };
}
