/** Entry point: creates the pieces of the app (src/app, src/ui) and connects them. */
import './theme.css';
import './styles.css';
import './fonts';
import type { App } from './app/app';
import { Assets } from './app/assets';
import { CanvasView } from './app/canvasview';
import { DocumentStore } from './app/document';
import { EffectsPanel } from './app/effectspanel';
import { initFileDrop } from './app/filedrop';
import { FontManager } from './app/fontmanager';
import { Hydrator } from './app/hydrate';
import { Importer } from './app/importer';
import { LayerClipboard } from './app/layerclipboard';
import { LayerStyles } from './app/layerstyles';
import { LookClipboard } from './app/lookclipboard';
import { MediaBar } from './app/mediabar';
import { menuBarMenus, openCanvasMenu, openRowMenu } from './app/menus';
import { MotionPanel } from './app/motionpanel';
import { Playback } from './app/playback';
import { initPresetFiles } from './app/presetfiles';
import { Preview } from './app/preview';
import { ProjectManager } from './app/projectmanager';
import { ProjectsPanel } from './app/projectspanel';
import { SessionRestorer } from './app/sessionrestore';
import { initShortcuts } from './app/shortcuts';
import { installTestApi } from './app/testapi';
import { TextLayers } from './app/textlayers';
import { Variants } from './app/variants';
import { VideoTrim } from './app/videotrim';
import { SESSION_VERSION, Session } from './session';
import { initCollapsibles } from './ui/collapse';
import { ContextMenu } from './ui/contextmenu';
import { byId } from './ui/dom';
import { ExportUI } from './ui/exportui';
import { GifSearchPanel } from './ui/gifsearch';
import { hydrateIcons } from './ui/icons';
import { LayersPanel } from './ui/layers';
import { MenuBar } from './ui/menubar';
import { initShell } from './ui/shell';
import { toast } from './ui/toast';

/** Menus, options bar, canvas and dock columns (panels by id: see ui/shell.ts). */
const shell = initShell();
hydrateIcons();

/*
 * The pieces, in the order they start. Some need others that come later (a menu that opens a
 * dialog): those are passed as functions, which nobody calls until everything exists.
 */

/* ---- state ---- */
const store = new DocumentStore();
const assets: Assets = new Assets(() => preview.engine.maxSize);
const fonts = new FontManager();
/** Saves the editing session in IndexedDB so a reload keeps everything. */
const session = new Session(
  () => ({ v: SESSION_VERSION, doc: store.doc, shots: restorer.shots, fonts: fonts.files, project: projects.current }),
  assets.source,
);

/* ---- canvas ---- */
const playback = new Playback(store, assets);
const preview = new Preview(store, assets, playback, () => fonts.epoch);
playback.onFrame = preview.request;
const closeText = (): void => text.editor.close();
const view = new CanvasView(store, assets, preview, {
  openText: (id) => text.openEditor(id),
  closeText,
  contextMenu: (id, x, y) => openCanvasMenu(app, menu, id, x, y),
  moved: () => text.editor.position(),
});

/* ---- panels ---- */
const layersPanel = new LayersPanel({
  doc: () => store.doc,
  bitmaps: assets.bitmaps,
  editDoc: store.editDoc,
  select: store.select,
  clampDocSize: assets.clampSize,
  toast,
  toastUndo: store.toastUndo,
  pickFiles: () => importer.pickFiles(),
  searchGifs: () => gifSearch.open(),
  editText: (id, patch, phase) => void text.edit(id, patch, phase),
  openTextEditor: (id) => text.openEditor(id),
  addTextLayer: () => void text.add(),
  mountFontList: (slot) => void text.picker.mount(slot),
  extraFonts: () => fonts,
  fontsVersion: () => fonts.version,
  loadLocalFonts: () => void text.listLocalFonts(),
  pickFontFile: () => text.pickFontFile(),
  fontVariants: (t) => fonts.variants(t),
  fontNote: (t) => fonts.note(t, store.doc.active),
  rowMenu: (id, x, y) => openRowMenu(app, menu, id, x, y),
  openStyle: (id, focus) => styles.open(id, focus),
  showEffects: () => shell.focus('effects'),
});
byId('layers').append(layersPanel.el);
byId('layer-props').append(layersPanel.propsEl);
const text = new TextLayers(store, assets, fonts, view, session, () => layersPanel.sync());
const effects = new EffectsPanel(store, playback);

/* ---- files, clipboard and projects ---- */
const importer = new Importer(store, assets, playback, view.fit);
initFileDrop((files) => void importer.importFiles(files));
const layerClip = new LayerClipboard(store, assets, layersPanel, importer, view.fit);
const hydrator = new Hydrator(assets, playback, fonts, text);
const projects = new ProjectManager(store, assets, playback, preview, fonts, view, hydrator, session);
const projectsPanel = new ProjectsPanel(store, projects);
const restorer = new SessionRestorer(session, store, fonts, hydrator, projects, view.fit);
initPresetFiles(store);

/* ---- effects over time ---- */
const variants = new Variants(store, preview);
const motionPanel = new MotionPanel(store);
const mediaBar = new MediaBar(playback, preview);
preview.onRendered = () => {
  mediaBar.flush();
  effects.syncAnimated();
};
initCollapsibles(document.body);

/** Every change of the document reaches the rest of the app here. */
store.onChange = (full, docTouched) => {
  if (docTouched) {
    document.body.classList.toggle('doc-transparent', !!store.doc.transparent);
    playback.sync();
    session.schedule();
    view.viewport.sync();
    layersPanel.sync();
    text.picker.markCurrent();
    text.editor.position();
    projectsPanel.syncLabel();
    view.cropTool.sync();
  }
  preview.request();
  effects.sync(full);
  if (full) motionPanel.sync();
};
projectsPanel.render();
store.onChange(true, true);

/* ---- dialogs and menus ---- */
const styles = new LayerStyles(store, closeText);
const trim = new VideoTrim(store, assets, playback, closeText);
const menu = new ContextMenu();
const exportUi = new ExportUI({
  engine: preview.engine,
  provider: preview.provider,
  players: playback.players,
  blobFor: assets.file,
  doc: () => store.doc,
  docName: () => projects.current?.name ?? store.doc.layers.find((l) => !l.text)?.name ?? 'circuitek',
  seed: () => store.fx.seed,
  toast,
  menu,
  pauseMedia: () => playback.pauseAll(),
  motion: () => playback.target()?.layer.fx?.motion ?? null,
});
byId('progress-cancel').addEventListener('click', () => exportUi.cancel());
/** GifCities · Internet Archive. Nothing is requested until the user searches inside the panel. */
const gifSearch = new GifSearchPanel({ toast, importFile: (f) => importer.importFiles([f]) });
const app: App = {
  shell, store, assets, playback, fonts, preview, view, layersPanel, text, effects, variants, importer, trim, layerClip,
  lookClip: new LookClipboard(store), styles, hydrator, session, projects, projectsPanel, exportUi, gifSearch,
  docDialogs: { doc: () => store.doc, editDoc: store.editDoc, clampDocSize: assets.clampSize, toast },
};
const menuBar = new MenuBar(byId('menus'), menuBarMenus(app));
document.body.append(gifSearch.el);
initShortcuts({ ...app, menuBar });

/* ---- session ---- */
void restorer.run();
window.addEventListener('pagehide', () => void session.flush());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') void session.flush();
});
installTestApi(app);
