/** Short message at the bottom of the screen (one at a time), optionally with a button. */
import { byId } from './dom';

let timer = 0;

export function toast(msg: string, action?: { label: string; run: () => void }): void {
  const el = byId('toast');
  el.textContent = msg;
  el.classList.toggle('has-action', !!action);
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'toast-action';
    b.textContent = action.label;
    b.addEventListener('click', () => {
      el.classList.remove('show');
      action.run();
    }, { once: true });
    el.append(' ', b);
  }
  el.classList.add('show');
  clearTimeout(timer);
  // Long enough to reach the button (WCAG 2.2.1); a plain message goes sooner.
  timer = window.setTimeout(() => el.classList.remove('show'), action ? 8000 : 2600);
}
