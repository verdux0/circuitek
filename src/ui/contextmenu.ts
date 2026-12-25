/**
 * Small context menu (one at a time). Opens next to the cursor, kept inside the viewport;
 * closes on a choice, a click / right click outside, Escape, scroll, resize or window blur.
 * It never scrolls: when it would be taller than the window its rows get compact.
 *
 * Items may open a submenu (▸), organised as in Photopea: on hover, and on click / Enter / →
 * for touch and keyboard; ← or Esc goes back to the parent list.
 * Keyboard: ↑ ↓ Home End move, Enter / Space choose.
 */
import { ico } from './icons';

export interface MenuItem {
  label: string;
  icon?: string;
  /** Shortcut shown on the right (informative). */
  keys?: string;
  disabled?: boolean;
  danger?: boolean;
  /** Opens a nested list instead of acting (the item then needs no action). */
  submenu?: MenuEntry[];
  action?: () => void;
}
export type MenuEntry = MenuItem | 'sep';

const MARGIN = 6;
const HOVER_DELAY = 120;

export class ContextMenu {
  private el: HTMLElement | null = null;
  private sub: HTMLElement | null = null;
  private subTimer = 0;
  private restoreFocus: HTMLElement | null = null;
  private readonly onDocPointer = (e: Event) => {
    const t = e.target as Node;
    if (this.el && !this.el.contains(t) && !this.sub?.contains(t)) this.close();
  };
  private readonly onKey = (e: KeyboardEvent) => this.key(e);
  private readonly onClose = () => this.close();

  get isOpen(): boolean {
    return this.el !== null;
  }

  open(clientX: number, clientY: number, entries: MenuEntry[], label = 'Menú'): void {
    this.close();
    const el = this.build(entries, label);
    document.body.append(el);
    this.el = el;
    this.restoreFocus = document.activeElement as HTMLElement | null;

    // Next to the cursor; flipped to the other side when it would leave the viewport.
    const r = this.fit(el);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    let x = clientX + 2;
    let y = clientY + 2;
    if (x + r.width > vw - MARGIN) x = Math.max(MARGIN, clientX - r.width - 2);
    if (y + r.height > vh - MARGIN) y = Math.max(MARGIN, Math.min(clientY - r.height - 2, vh - r.height - MARGIN));
    // Never past the left / right edge either (narrow phones, menus opened near a border).
    x = Math.max(MARGIN, Math.min(x, vw - r.width - MARGIN));
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;

    // Listeners are added after this event finishes so the opening click does not close it.
    setTimeout(() => {
      if (this.el !== el) return;
      document.addEventListener('pointerdown', this.onDocPointer, true);
      document.addEventListener('contextmenu', this.onDocPointer, true);
      document.addEventListener('wheel', this.onClose, { capture: true, passive: true });
      window.addEventListener('resize', this.onClose);
      window.addEventListener('blur', this.onClose);
      document.addEventListener('keydown', this.onKey, true);
    });
    this.items(el)[0]?.focus({ preventScroll: true });
  }

  /** Called once when the open menu closes (e.g. to reset aria-expanded on its button). */
  onClosed: (() => void) | null = null;

  close(): void {
    if (!this.el) return;
    clearTimeout(this.subTimer);
    this.sub?.remove();
    this.sub = null;
    this.el.remove();
    this.el = null;
    const cb = this.onClosed;
    this.onClosed = null;
    cb?.();
    document.removeEventListener('pointerdown', this.onDocPointer, true);
    document.removeEventListener('contextmenu', this.onDocPointer, true);
    document.removeEventListener('wheel', this.onClose, { capture: true });
    window.removeEventListener('resize', this.onClose);
    window.removeEventListener('blur', this.onClose);
    document.removeEventListener('keydown', this.onKey, true);
    if (this.restoreFocus?.isConnected) this.restoreFocus.focus({ preventScroll: true });
    this.restoreFocus = null;
  }

  private build(entries: MenuEntry[], label: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'ctx-menu';
    el.setAttribute('role', 'menu');
    el.setAttribute('aria-label', label);
    entries.forEach((it, i) => {
      if (it === 'sep') {
        if (i > 0 && i < entries.length - 1) el.insertAdjacentHTML('beforeend', '<div class="ctx-sep" role="separator"></div>');
        return;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ctx-item' + (it.danger ? ' danger' : '');
      b.setAttribute('role', 'menuitem');
      b.tabIndex = -1;
      b.disabled = !!it.disabled;
      const right = it.submenu ? '<span class="ctx-arrow" aria-hidden="true">▸</span>' : it.keys ? `<kbd>${it.keys}</kbd>` : '';
      b.innerHTML = `${it.icon ? ico(it.icon) : '<span class="ico"></span>'}<span class="ctx-label">${it.label}</span>${right}`;
      if (it.submenu) {
        const items = it.submenu;
        b.setAttribute('aria-haspopup', 'menu');
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('pointerenter', (e) => {
          clearTimeout(this.subTimer);
          if ((e as PointerEvent).pointerType === 'mouse') this.subTimer = window.setTimeout(() => this.showSub(b, items, it.label), HOVER_DELAY);
        });
        b.addEventListener('click', () => {
          clearTimeout(this.subTimer);
          this.showSub(b, items, it.label);
          if (this.sub) this.items(this.sub)[0]?.focus({ preventScroll: true });
        });
      } else {
        b.addEventListener('pointerenter', () => {
          clearTimeout(this.subTimer);
          // Pointing at another item of the main list closes the open submenu.
          if (b.parentElement === this.el) this.subTimer = window.setTimeout(() => this.hideSub(), HOVER_DELAY);
        });
        b.addEventListener('click', () => {
          this.close();
          it.action?.();
        });
      }
      el.append(b);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    return el;
  }

  /** Measures a list once it is in the page; compact rows if it is taller than the window. */
  private fit(el: HTMLElement): DOMRect {
    const vh = document.documentElement.clientHeight;
    if (el.getBoundingClientRect().height > vh - MARGIN * 2) el.classList.add('compact');
    return el.getBoundingClientRect();
  }

  private showSub(parent: HTMLButtonElement, entries: MenuEntry[], label: string): void {
    if (!this.el || parent.disabled) return;
    if (this.sub && parent.getAttribute('aria-expanded') === 'true') return;
    this.hideSub();
    const sub = this.build(entries, label);
    sub.classList.add('ctx-sub');
    document.body.append(sub);
    const r = parent.getBoundingClientRect();
    const s = this.fit(sub);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    // To the right of the parent; to the left when it would not fit; overlapping on phones.
    const x = r.right + s.width <= vw - MARGIN ? r.right : r.left - s.width >= MARGIN ? r.left - s.width : Math.max(MARGIN, vw - s.width - MARGIN);
    const y = Math.max(MARGIN, Math.min(r.top - MARGIN, vh - s.height - MARGIN));
    sub.style.left = `${Math.round(x)}px`;
    sub.style.top = `${Math.round(y)}px`;
    parent.setAttribute('aria-expanded', 'true');
    this.sub = sub;
  }

  private hideSub(): void {
    if (!this.sub) return;
    this.sub.remove();
    this.sub = null;
    this.el?.querySelector('[aria-expanded="true"]')?.setAttribute('aria-expanded', 'false');
  }

  private items(list: HTMLElement): HTMLButtonElement[] {
    return [...list.querySelectorAll<HTMLButtonElement>('.ctx-item:not(:disabled)')];
  }

  private key(e: KeyboardEvent): void {
    // The menu owns the keyboard while open (no editor shortcuts underneath).
    e.stopPropagation();
    if (!this.el) return;
    const inSub = !!this.sub?.contains(document.activeElement);
    const list = inSub ? this.sub! : this.el;
    const items = this.items(list);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const cur = items[i];
    const go = (n: number) => {
      e.preventDefault();
      items[(n + items.length) % items.length]?.focus();
    };
    const back = () => {
      e.preventDefault();
      const parent = this.el?.querySelector<HTMLElement>('[aria-expanded="true"]');
      this.hideSub();
      parent?.focus();
    };
    if (e.key === 'Escape' && inSub) back();
    else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      this.close();
    } else if (e.key === 'ArrowLeft' && inSub) back();
    else if (e.key === 'ArrowRight' && cur?.getAttribute('aria-haspopup')) {
      e.preventDefault();
      cur.click();
    } else if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? items.length - 1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      (cur ?? items[0])?.click();
    }
  }
}
