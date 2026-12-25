/** What the menus offer: the menu bar, and the context menus of the viewer and the layer rows. */
import { flipLayer, getLayer, rotateLayer, type Layer } from '../doc';
import { PROJECT_EXT } from '../projects';
import type { ContextMenu, MenuEntry } from '../ui/contextmenu';
import { canvasSizeDialog, imageSizeDialog, shortcutsDialog } from '../ui/docdialogs';
import type { MenuDef, MenuEntryDef } from '../ui/menubar';
import { toast } from '../ui/toast';
import type { App } from './app';
import { shortcutText } from './shortcuts';

const SELECT_LAYER = 'Selecciona una capa';

/* ------------------------------ menu bar (Photopea reference, section 3) ------------------------------ */
export function menuBarMenus(a: App): MenuDef[] {
  const { store, layersPanel, view, shell } = a;
  /** Why an entry that needs a document is greyed out (null = there is one). */
  const noDoc = (): string | null => (store.isEmpty ? 'Importa una imagen, GIF o vídeo primero' : null);
  const noLayer = (why = SELECT_LAYER): string | null => (store.doc.active ? null : why);
  return [
    {
      id: 'file',
      label: 'Archivo',
      items: () => [
        { label: 'Nuevo', keys: shortcutText('new'), action: a.projects.newDocument, disabled: store.isEmpty ? 'El documento ya está vacío' : null },
        { label: 'Abrir…', keys: shortcutText('open'), action: a.projectsPanel.pickFile },
        { label: 'Abrir y colocar…', keys: shortcutText('import'), action: a.importer.pickFiles },
        { label: 'Abrir Más', submenu: () => [{ label: 'Buscar GIF en GifCities…', keys: shortcutText('gifs'), action: () => a.gifSearch.open() }] },
        'sep',
        { label: 'Guardar', keys: shortcutText('save'), action: () => void a.projects.save(false), disabled: noDoc() },
        { label: 'Guardar Más', submenu: () => [{ label: 'Guardar como proyecto nuevo', keys: shortcutText('save-new'), action: () => void a.projects.save(true), disabled: noDoc() }] },
        {
          label: 'Exportar como',
          submenu: () => [
            { label: 'Proyecto', ext: PROJECT_EXT, disabled: noDoc(), action: () => void a.projects.exportCurrent() },
            'sep',
            ...a.exportUi.formats().map((f) => ({ label: f.label, ext: f.ext, disabled: f.why, action: () => a.exportUi.openDialog(f.format) })),
          ],
        },
      ],
    },
    {
      id: 'edit',
      label: 'Editar',
      items: () => [
        { label: 'Deshacer', keys: shortcutText('undo'), action: () => store.undo(), disabled: !store.canUndo },
        { label: 'Rehacer', keys: shortcutText('redo'), action: () => store.redo(), disabled: !store.canRedo },
        'sep',
        { label: 'Cortar', keys: shortcutText('cut'), action: () => a.layerClip.copy(true), disabled: noLayer() },
        { label: 'Copiar', keys: shortcutText('copy'), action: () => a.layerClip.copy(false), disabled: noLayer() },
        { label: 'Pegar', keys: shortcutText('paste'), action: a.layerClip.paste, disabled: a.layerClip.hasLayer ? null : 'No hay ninguna capa copiada' },
      ],
    },
    {
      id: 'image',
      label: 'Imagen',
      items: () => [
        { label: 'Tamaño de lienzo…', action: () => canvasSizeDialog(a.docDialogs), disabled: noDoc() },
        { label: 'Tamaño de la imagen…', keys: shortcutText('image-size'), action: () => imageSizeDialog(a.docDialogs), disabled: noDoc() },
        {
          label: 'Transformar',
          disabled: noDoc(),
          submenu: () => [
            { label: 'Rotar 90° a la izquierda', action: () => layersPanel.docAction('rot-l') },
            { label: 'Rotar 90° a la derecha', action: () => layersPanel.docAction('rot-r') },
            { label: 'Voltear horizontal', action: () => layersPanel.docAction('flip-h') },
            { label: 'Voltear vertical', action: () => layersPanel.docAction('flip-v') },
          ],
        },
        { label: 'Recortar…', keys: shortcutText('crop'), action: view.openCrop, disabled: noDoc() },
        { label: 'Recortar vídeo…', keys: shortcutText('trim'), action: a.trim.open, disabled: noDoc() ?? a.trim.whyNot() },
        { label: 'Recortar a la capa', action: () => layersPanel.docAction('crop-active'), disabled: noDoc() ?? noLayer(`${SELECT_LAYER}: el lienzo se recorta a ella`) },
        { label: 'Mostrar todo', action: () => layersPanel.docAction('crop-all'), disabled: noDoc() },
      ],
    },
    {
      id: 'view',
      label: 'Ver',
      items: () => [
        { label: 'Acercar', keys: shortcutText('zoom-in'), action: view.zoomIn, disabled: noDoc() },
        { label: 'Alejar', keys: shortcutText('zoom-out'), action: view.zoomOut, disabled: noDoc() },
        { label: 'Encajar en pantalla', keys: shortcutText('fit'), action: view.fit, disabled: noDoc() },
        { label: 'Píxeles reales', keys: shortcutText('actual-size'), action: view.actualSize, disabled: noDoc() },
      ],
    },
    {
      id: 'window',
      label: 'Ventana',
      items: (): MenuEntryDef[] => [
        ...shell.registry.ids().map((id): MenuEntryDef => ({ label: shell.registry.get(id)!.title, checked: shell.visible(id), action: () => shell.toggle(id) })),
        'sep',
        {
          label: 'Restablecer diseño de paneles',
          action: () => {
            shell.resetLayout();
            toast('Paneles con su tamaño y posición de fábrica');
          },
        },
      ],
    },
    { id: 'shortcuts', label: 'Atajos', action: shortcutsDialog },
  ];
}

/* ------------------------------ context menus ------------------------------ */
/** Layer style entries (submenu «Estilo de capa ▸», as in Photopea). */
function styleItems(a: App, id: string): MenuEntry[] {
  const { styles, lookClip } = a;
  const copied = lookClip.style;
  return [
    { label: 'Opciones de estilo…', icon: 'style', action: () => styles.open(id) },
    { label: 'Borrar estilo de capa', icon: 'eraser', disabled: !styles.has(id), action: () => styles.clear(id) },
    { label: styles.anyShown ? 'Ocultar todos los efectos' : 'Mostrar todos los efectos', icon: 'eye-off', disabled: !styles.any, action: styles.toggleAll },
    'sep',
    { label: 'Clonar estilo', icon: 'brush', keys: shortcutText('copy-style'), action: () => lookClip.copyStyle(id) },
    { label: copied ? `Pegar estilo de «${copied.from.slice(0, 18)}»` : 'Pegar estilo', icon: 'paste', keys: shortcutText('paste-style'), disabled: !copied, action: () => lookClip.pasteStyle(id) },
  ];
}
/** Circuit entries (submenu «Circuito ▸»). */
function circuitItems({ lookClip }: App, id: string): MenuEntry[] {
  const copied = lookClip.circuit;
  return [
    { label: 'Clonar circuito', icon: 'circuit', keys: shortcutText('copy-circuit'), action: () => lookClip.copyCircuit(id) },
    { label: copied ? `Soldar circuito de «${copied.from.slice(0, 18)}»` : 'Soldar circuito', icon: 'paste', keys: shortcutText('paste-circuit'), disabled: !copied, action: () => lookClip.pasteCircuit(id) },
  ];
}
function transformItems({ store }: App, l: Layer): MenuEntry[] {
  const edit = (fn: (x: Layer) => void) => () => store.editLayer(l.id, fn);
  return [
    { label: 'Girar 90° a la izquierda', icon: 'rot-l', keys: shortcutText('rotate-left'), action: edit((x) => rotateLayer(x, -90)) },
    { label: 'Girar 90° a la derecha', icon: 'rot-r', keys: shortcutText('rotate-right'), action: edit((x) => rotateLayer(x, 90)) },
    { label: 'Girar 180°', icon: 'more', action: edit((x) => rotateLayer(x, 180)) },
    { label: 'Enderezar (0°)', icon: 'rot-0', disabled: l.rotation === 0, action: edit((x) => (x.rotation = 0)) },
    'sep',
    { label: 'Espejo horizontal', icon: 'flip-h', keys: shortcutText('flip-h'), action: edit((x) => flipLayer(x, 'h')) },
    { label: 'Espejo vertical', icon: 'flip-v', keys: shortcutText('flip-v'), action: edit((x) => flipLayer(x, 'v')) },
  ];
}
function layerItems(a: App, l: Layer, pasteItem: MenuEntry): MenuEntry[] {
  const { store, layersPanel, layerClip, shell } = a;
  const { layers } = store.doc;
  return [
    { label: 'Transformar', icon: 'rot-r', submenu: transformItems(a, l) },
    { label: 'Estilo de capa', icon: 'style', submenu: styleItems(a, l.id) },
    { label: 'Circuito', icon: 'circuit', submenu: circuitItems(a, l.id) },
    'sep',
    { label: 'Copiar capa', icon: 'copy', keys: shortcutText('copy'), action: () => layerClip.copy(false) },
    { label: 'Cortar capa', icon: 'cut', keys: shortcutText('cut'), action: () => layerClip.copy(true) },
    pasteItem,
    { label: 'Duplicar', icon: 'duplicate', keys: shortcutText('duplicate'), action: () => layersPanel.duplicateActive() },
    {
      label: 'Organizar',
      icon: 'up',
      submenu: [
        { label: 'Subir una posición', icon: 'up', disabled: layers.indexOf(l) === layers.length - 1, action: () => layersPanel.layerAction('up') },
        { label: 'Bajar una posición', icon: 'down', disabled: layers.indexOf(l) === 0, action: () => layersPanel.layerAction('down') },
      ],
    },
    {
      label: 'Renombrar',
      icon: 'pencil',
      keys: shortcutText('rename'),
      action: () => {
        shell.focus('layers');
        layersPanel.renameActive();
      },
    },
    'sep',
    { label: 'Eliminar capa', icon: 'trash', keys: shortcutText('delete'), danger: true, action: () => layersPanel.deleteActive() },
  ];
}

/** Menu of a row in the layers panel. */
export function openRowMenu(a: App, menu: ContextMenu, id: string, x: number, y: number): void {
  const l = getLayer(a.store.doc, id);
  if (!l) return;
  menu.open(x, y, [...styleItems(a, id), 'sep', ...circuitItems(a, id)], `Capa ${l.name}`);
}
/** Menu of the viewer: the layer under the pointer, or the empty canvas (id = null). */
export function openCanvasMenu(a: App, menu: ContextMenu, id: string | null, x: number, y: number): void {
  a.text.editor.close();
  const l = getLayer(a.store.doc, id);
  const pasteItem: MenuEntry = { label: 'Pegar capa', icon: 'paste', keys: shortcutText('paste'), disabled: !a.layerClip.hasLayer, action: a.layerClip.paste };
  if (l) return menu.open(x, y, layerItems(a, l, pasteItem), `Capa ${l.name}`);
  menu.open(x, y, [
    pasteItem,
    'sep',
    { label: 'Añadir imágenes', icon: 'image', keys: shortcutText('import'), action: a.importer.pickFiles },
    { label: 'Añadir texto', icon: 'type', keys: shortcutText('text'), action: () => void a.text.add() },
  ], 'Visor');
}
