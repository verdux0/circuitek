/** The pieces main.ts creates, for the modules that reach many of them (shortcuts, menus, test API). */
import type { Session } from '../session';
import type { DocDialogHost } from '../ui/docdialogs';
import type { ExportUI } from '../ui/exportui';
import type { GifSearchPanel } from '../ui/gifsearch';
import type { LayersPanel } from '../ui/layers';
import type { MenuBar } from '../ui/menubar';
import type { Shell } from '../ui/shell';
import type { Assets } from './assets';
import type { CanvasView } from './canvasview';
import type { DocumentStore } from './document';
import type { EffectsPanel } from './effectspanel';
import type { FontManager } from './fontmanager';
import type { Hydrator } from './hydrate';
import type { Importer } from './importer';
import type { LayerClipboard } from './layerclipboard';
import type { LayerStyles } from './layerstyles';
import type { LookClipboard } from './lookclipboard';
import type { Playback } from './playback';
import type { Preview } from './preview';
import type { ProjectManager } from './projectmanager';
import type { ProjectsPanel } from './projectspanel';
import type { TextLayers } from './textlayers';
import type { Variants } from './variants';
import type { VideoTrim } from './videotrim';

export interface App {
  shell: Shell;
  store: DocumentStore;
  assets: Assets;
  playback: Playback;
  fonts: FontManager;
  preview: Preview;
  view: CanvasView;
  layersPanel: LayersPanel;
  text: TextLayers;
  effects: EffectsPanel;
  variants: Variants;
  importer: Importer;
  trim: VideoTrim;
  layerClip: LayerClipboard;
  lookClip: LookClipboard;
  styles: LayerStyles;
  hydrator: Hydrator;
  session: Session;
  projects: ProjectManager;
  projectsPanel: ProjectsPanel;
  exportUi: ExportUI;
  gifSearch: GifSearchPanel;
  /** What the canvas / image size dialogs need. */
  docDialogs: DocDialogHost;
}
/** The shortcuts also ask the menu bar, whose entries read their key texts from them. */
export type AppWithMenu = App & { menuBar: MenuBar };
