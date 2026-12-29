import { describe, expect, it } from 'vitest';
import type { App } from '../src/app/app';
import { findShortcut, shortcutText } from '../src/app/shortcuts';

/** Just what the conditions of the table look at. */
function app(o: { active?: boolean; locked?: boolean; sheet?: boolean; moving?: boolean } = {}): App {
  const active = o.active ? { id: 'L1', locked: !!o.locked } : undefined;
  return {
    store: { active, doc: { active: active?.id ?? null } },
    effects: { rewire: { isOpen: !!o.sheet } },
    variants: { isOpen: false },
    playback: { target: () => (o.moving ? {} : null) },
  } as unknown as App;
}
/** `press` reads «Ctrl+Alt+c»; `on` = selector the focused element matches. */
function find(a: App, press: string, on = '', repeat = false): string | undefined {
  const mods = press.split('+').slice(0, -1);
  const target = { closest: (s: string) => (on && s.split(', ').includes(on) ? {} : null), matches: (s: string) => s === on };
  const e = { key: press.endsWith('+') ? '+' : press.split('+').at(-1), ctrlKey: mods.includes('Ctrl'), metaKey: false, altKey: mods.includes('Alt'), shiftKey: mods.includes('Shift'), repeat, target };
  return findShortcut(a, e as unknown as KeyboardEvent)?.id;
}
Object.assign(globalThis, { document: { body: {} }, window: { getSelection: () => null } });

describe('keyboard shortcuts', () => {
  it('Ctrl+C and Ctrl+V change meaning with Alt and Shift', () => {
    const a = app({ active: true });
    expect(['Ctrl+c', 'Ctrl+Alt+c', 'Ctrl+Alt+Shift+C'].map((k) => find(a, k))).toEqual(['copy', 'copy-style', 'copy-circuit']);
    expect(['Ctrl+v', 'Ctrl+Alt+v', 'Ctrl+Alt+Shift+V'].map((k) => find(a, k))).toEqual(['paste', 'paste-style', 'paste-circuit']);
    expect(find(app(), 'Ctrl+Alt+c')).toBe('copy');
  });
  it('Shift tells undo from redo, save from save as new, crop from trim, and the two flips', () => {
    const a = app({ active: true });
    expect(['Ctrl+z', 'Ctrl+Shift+Z', 'Ctrl+y'].map((k) => find(a, k))).toEqual(['undo', 'redo', 'redo-y']);
    expect(['Ctrl+s', 'Ctrl+Shift+S', 'c', 'Shift+C', 'h', 'Shift+H'].map((k) => find(a, k))).toEqual(['save', 'save-new', 'crop', 'trim', 'flip-h', 'flip-v']);
  });
  it('an open sheet stops everything but the document shortcuts and Esc', () => {
    const a = app({ active: true, sheet: true });
    expect(['Ctrl+z', 'Ctrl+Alt+n', 'Escape', 'r', 'Ctrl+s', 'Delete'].map((k) => find(a, k))).toEqual(['undo', 'new', 'close-sheet', 'sheet-open', 'sheet-open', 'sheet-open']);
  });
  it('layer keys need an active, unlocked layer; focused controls keep their own', () => {
    expect(['ArrowLeft', 'Delete', '[', 'h'].map((k) => find(app(), k))).toEqual([undefined, undefined, undefined, undefined]);
    const locked = app({ active: true, locked: true });
    expect(['ArrowLeft', 'Delete', '[', 'h'].map((k) => find(locked, k))).toEqual(['nudge', 'delete', undefined, undefined]);
    const a = app({ active: true });
    expect(find(a, 'ArrowLeft', '.slider-row')).toBeUndefined();
    expect(find(a, 'Delete', '.slider-row')).toBeUndefined();
    expect(find(a, 'Delete', '.layers')).toBe('delete');
  });
  it('holding a key, buttons and playback', () => {
    expect([find(app(), 'b'), find(app(), 'b', '', true), find(app(), 't', '', true)]).toEqual(['compare', undefined, undefined]);
    expect([find(app(), ' '), find(app(), ' ', 'button')]).toEqual(['play', undefined]);
    expect([find(app(), ','), find(app({ moving: true }), ','), find(app({ moving: true }), 'm')]).toEqual([undefined, 'previous-frame', 'mute']);
  });
  it('zoom keys work with and without Ctrl; Alt alone does nothing', () => {
    expect(['Ctrl++', '+', 'Ctrl+0', '1', 'Alt+h'].map((k) => find(app({ active: true }), k))).toEqual(['zoom-in', 'zoom-in-key', 'fit', 'actual-size-key', undefined]);
  });
  it('gives the menus their texts', () => {
    expect([shortcutText('copy-circuit'), shortcutText('delete'), shortcutText('new')]).toEqual(['Ctrl+Alt+Shift+C', 'Supr', 'Alt+Ctrl+N']);
  });
});
