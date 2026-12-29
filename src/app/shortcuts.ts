/**
 * Keyboard shortcuts, as one table: which key, when it applies and what it does. The menus take
 * the text they show from here too (shortcutText).
 *
 * The order matters: the first row that matches wins, and nothing below it is looked at.
 */
import { flipLayer, rotateLayer, type Layer } from '../doc';
import { hasTextSelection } from '../ui/dom';
import { imageSizeDialog } from '../ui/docdialogs';
import type { App, AppWithMenu } from './app';

export interface Shortcut {
  id: string;
  /** How the menus write it (when a menu has it). */
  text?: string;
  /** Lower-case `KeyboardEvent.key` values; without it, any key. */
  key?: readonly string[];
  /** Modifiers: true = pressed, false = not pressed, missing = either. `mod` is Ctrl (⌘ on a Mac). */
  mod?: boolean;
  alt?: boolean;
  shift?: boolean;
  /** Extra condition; when it fails the search goes on with the rows below. */
  when?: (a: App, e: KeyboardEvent) => boolean;
  /** The browser must not do its own thing with this key. */
  prevent?: boolean;
  run: (a: App, e: KeyboardEvent) => void;
}

const onElement = (e: KeyboardEvent, selector: string): boolean => (e.target as HTMLElement).closest(selector) !== null;
const hasActive = (a: App): boolean => a.store.active !== undefined;
const canEditActive = (a: App): boolean => hasActive(a) && !a.store.active!.locked;
const isMoving = (a: App): boolean => a.playback.target() !== null;
const editActive = (a: App, fn: (l: Layer) => void): void => a.store.editLayer(a.store.active!.id, fn);
/** Knobs and other focused widgets use the arrows themselves. */
const onWidget = (e: KeyboardEvent): boolean => e.target !== document.body && onElement(e, '.slider-row, .layers, .dock-col, [role="slider"]');

const ARROWS: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };

/** Ctrl + letter shortcuts that work even with a sheet (rewire board, variants) open. */
const EVERYWHERE = [
  { id: 'new', text: 'Alt+Ctrl+N', key: ['n'], mod: true, alt: true, prevent: true, run: (a) => a.projects.newDocument() },
  { id: 'image-size', text: 'Alt+Ctrl+I', key: ['i'], mod: true, alt: true, prevent: true, run: (a) => !a.store.isEmpty && imageSizeDialog(a.docDialogs) },
  { id: 'open', text: 'Ctrl+O', key: ['o'], mod: true, alt: false, prevent: true, run: (a) => a.projectsPanel.pickFile() },
  { id: 'redo', text: 'Ctrl+Shift+Z', key: ['z'], mod: true, shift: true, prevent: true, run: (a) => a.store.redo() },
  { id: 'undo', text: 'Ctrl+Z', key: ['z'], mod: true, prevent: true, run: (a) => a.store.undo() },
  { id: 'redo-y', key: ['y'], mod: true, prevent: true, run: (a) => a.store.redo() },
] as const satisfies readonly Shortcut[];

/**
 * A sheet is open: no shortcut goes past these two. Esc closes it even when focus fell back to
 * the page (e.g. after the cable list was redrawn under a knob that had focus).
 */
const sheetOpen = (a: App): boolean => a.effects.rewire.isOpen || a.variants.isOpen;
const SHEETS = [
  {
    id: 'close-sheet', key: ['escape'], when: sheetOpen,
    run: (a) => {
      if (a.effects.rewire.isOpen) a.effects.rewire.close();
      a.variants.close();
    },
  },
  { id: 'sheet-open', when: sheetOpen, run: () => {} },
] as const satisfies readonly Shortcut[];

const WITH_CTRL = [
  // Like other editors (instead of the browser zoom).
  { id: 'zoom-in', text: 'Ctrl++', key: ['+', '='], mod: true, prevent: true, run: (a) => a.view.zoomIn() },
  { id: 'zoom-out', text: 'Ctrl+−', key: ['-'], mod: true, prevent: true, run: (a) => a.view.zoomOut() },
  { id: 'fit', text: 'Ctrl+0', key: ['0'], mod: true, prevent: true, run: (a) => a.view.fit() },
  { id: 'actual-size', text: 'Ctrl+1', key: ['1'], mod: true, prevent: true, run: (a) => a.view.actualSize() },
  { id: 'duplicate', text: 'Ctrl+J', key: ['j'], mod: true, prevent: true, run: (a) => a.layersPanel.duplicateActive() },
  { id: 'save-new', text: 'Ctrl+Shift+S', key: ['s'], mod: true, shift: true, prevent: true, run: (a) => void a.projects.save(true) },
  { id: 'save', text: 'Ctrl+S', key: ['s'], mod: true, prevent: true, run: (a) => void a.projects.save(false) },
  { id: 'copy-circuit', text: 'Ctrl+Alt+Shift+C', key: ['c'], mod: true, alt: true, shift: true, when: (a) => !!a.store.doc.active, prevent: true, run: (a) => a.lookClip.copyCircuit(a.store.doc.active!) },
  { id: 'paste-circuit', text: 'Ctrl+Alt+Shift+V', key: ['v'], mod: true, alt: true, shift: true, when: (a) => !!a.store.doc.active, prevent: true, run: (a) => a.lookClip.pasteCircuit(a.store.doc.active!) },
  { id: 'copy-style', text: 'Ctrl+Alt+C', key: ['c'], mod: true, alt: true, when: (a) => !!a.store.doc.active, prevent: true, run: (a) => a.lookClip.copyStyle(a.store.doc.active!) },
  { id: 'paste-style', text: 'Ctrl+Alt+V', key: ['v'], mod: true, alt: true, when: (a) => !!a.store.doc.active, prevent: true, run: (a) => a.lookClip.pasteStyle(a.store.doc.active!) },
  // Layer clipboard: the browser's copy / cut / paste events must follow, so nothing is prevented.
  { id: 'copy', text: 'Ctrl+C', key: ['c'], mod: true, when: () => !hasTextSelection(), run: (a) => a.layerClip.copy(false) },
  { id: 'cut', text: 'Ctrl+X', key: ['x'], mod: true, when: () => !hasTextSelection(), run: (a) => a.layerClip.copy(true) },
  { id: 'paste', text: 'Ctrl+V', key: ['v'], mod: true, run: (a) => a.layerClip.expectPaste() },
] as const satisfies readonly Shortcut[];

const PLAIN = { mod: false, alt: false } as const;
const SINGLE_KEYS = [
  { ...PLAIN, id: 'deselect', key: ['escape'], run: (a) => a.store.select(null) },
  { ...PLAIN, id: 'rename', text: 'F2', key: ['f2'], prevent: true, run: (a) => a.layersPanel.renameActive() },
  { ...PLAIN, id: 'zoom-in-key', key: ['+', '='], run: (a) => a.view.zoomIn() },
  { ...PLAIN, id: 'zoom-out-key', key: ['-'], run: (a) => a.view.zoomOut() },
  { ...PLAIN, id: 'fit-key', key: ['0'], run: (a) => a.view.fit() },
  { ...PLAIN, id: 'actual-size-key', key: ['1'], run: (a) => a.view.actualSize() },
  {
    ...PLAIN, id: 'nudge', key: Object.keys(ARROWS), when: (a, e) => hasActive(a) && !onWidget(e), prevent: true,
    run: (a, e) => {
      const [x, y] = ARROWS[e.key.toLowerCase()];
      const step = e.shiftKey ? 10 : 1;
      a.layersPanel.nudge(x * step, y * step);
    },
  },
  { ...PLAIN, id: 'delete', text: 'Supr', key: ['delete', 'backspace'], when: (a, e) => hasActive(a) && !onElement(e, '.slider-row'), prevent: true, run: (a) => a.layersPanel.deleteActive() },
  { ...PLAIN, id: 'rotate-left', text: '[', key: ['['], when: canEditActive, prevent: true, run: (a) => editActive(a, (l) => rotateLayer(l, -90)) },
  { ...PLAIN, id: 'rotate-right', text: ']', key: [']'], when: canEditActive, prevent: true, run: (a) => editActive(a, (l) => rotateLayer(l, 90)) },
  { ...PLAIN, id: 'flip-v', text: 'Shift+H', key: ['h'], shift: true, when: canEditActive, prevent: true, run: (a) => editActive(a, (l) => flipLayer(l, 'v')) },
  { ...PLAIN, id: 'flip-h', text: 'H', key: ['h'], when: canEditActive, prevent: true, run: (a) => editActive(a, (l) => flipLayer(l, 'h')) },
  // While held (see keyup below).
  { ...PLAIN, id: 'compare', key: ['b'], when: (_a, e) => !e.repeat, run: (a) => a.preview.compare(true) },
  { ...PLAIN, id: 'rewire', key: ['w'], run: (a) => a.effects.openRewire() },
  { ...PLAIN, id: 'random', key: ['r'], run: (a) => a.effects.randomize() },
  { ...PLAIN, id: 'variants', key: ['v'], run: (a) => void a.variants.show() },
  { ...PLAIN, id: 'import', text: 'I', key: ['i'], run: (a) => a.importer.pickFiles() },
  { ...PLAIN, id: 'gifs', text: 'G', key: ['g'], run: (a) => a.gifSearch.open() },
  { ...PLAIN, id: 'trim', text: 'Shift+C', key: ['c'], shift: true, run: (a) => a.trim.open() },
  { ...PLAIN, id: 'crop', text: 'C', key: ['c'], run: (a) => a.view.openCrop() },
  { ...PLAIN, id: 'text', text: 'T', key: ['t'], when: (_a, e) => !e.repeat, prevent: true, run: (a) => void a.text.add() },
  // With layers, Space is play / pause (as in every player); otherwise Capture.
  {
    ...PLAIN, id: 'play', key: [' '], when: (_a, e) => !(e.target as HTMLElement).matches('button'), prevent: true,
    run: (a) => {
      if (isMoving(a)) a.playback.toggle();
      else void a.projects.save(true);
    },
  },
  { ...PLAIN, id: 'previous-frame', key: [','], when: isMoving, prevent: true, run: (a) => a.playback.target()!.player.step(-1) },
  { ...PLAIN, id: 'next-frame', key: ['.'], when: isMoving, prevent: true, run: (a) => a.playback.target()!.player.step(1) },
  {
    ...PLAIN, id: 'mute', key: ['m'], when: isMoving,
    run: (a) => {
      const { player } = a.playback.target()!;
      if (player.kind === 'video') player.muted = !player.muted;
    },
  },
] as const satisfies readonly Shortcut[];

const SHORTCUTS = [...EVERYWHERE, ...SHEETS, ...WITH_CTRL, ...SINGLE_KEYS];
type WithText = Extract<(typeof SHORTCUTS)[number], { text: string }>;

/** The shortcut of an action, as the menus write it. */
export const shortcutText = (id: WithText['id']): string => (SHORTCUTS as readonly Shortcut[]).find((s) => s.id === id)!.text!;

/** The row that takes this key press, if any. */
export function findShortcut(a: App, e: KeyboardEvent): Shortcut | undefined {
  const key = e.key.toLowerCase();
  const fits = (want: boolean | undefined, pressed: boolean): boolean => want === undefined || want === pressed;
  return (SHORTCUTS as readonly Shortcut[]).find(
    (s) => (!s.key || s.key.includes(key)) && fits(s.mod, e.ctrlKey || e.metaKey) && fits(s.alt, e.altKey) && fits(s.shift, e.shiftKey) && (!s.when || s.when(a, e)),
  );
}

export function initShortcuts(a: AppWithMenu): void {
  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).matches('input, select, textarea')) return;
    // The export dialog / progress, the GIF search and an open menu own the keyboard.
    if (a.exportUi.dialogOpen || a.exportUi.busy || a.gifSearch.isOpen || a.menuBar.isOpen) return;
    const s = findShortcut(a, e);
    if (!s) return;
    if (s.prevent) e.preventDefault();
    s.run(a, e);
  });
  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'b') a.preview.compare(false);
  });
}
