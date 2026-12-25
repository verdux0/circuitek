/** Saved projects: which one the document belongs to, and saving, opening, exporting them. */
import { cloneDoc, emptyDoc, newId, type DocState } from '../doc';
import { download } from '../export/save';
import { formatTime } from '../media/timing';
import { PROJECT_VERSION, ProjectStore, buildProjectFile, parseProjectFile, projectFileName, type ProjectMeta, type ProjectRecord } from '../projects';
import type { Session } from '../session';
import { byId } from '../ui/dom';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { CanvasView } from './canvasview';
import type { DocumentStore } from './document';
import type { FontManager } from './fontmanager';
import type { Hydrator } from './hydrate';
import type { Playback } from './playback';
import type { Preview } from './preview';

export interface CurrentProject {
  id: string;
  name: string;
}

export class ProjectManager {
  /** Saved projects (own IndexedDB database). */
  readonly store = new ProjectStore();
  /** Every saved project. */
  list: ProjectMeta[] = [];
  /** Project the document was opened from / saved as (Ctrl+S updates it). */
  private open_: CurrentProject | null = null;
  /** Document JSON at the last save / open of the project (unsaved-changes dot). */
  private savedJson = '';
  /** The list of projects has changed. */
  onList: () => void = () => {};
  /** Another project is open, or it has a new name or saved state. */
  onCurrent: () => void = () => {};

  constructor(
    private readonly docs: DocumentStore,
    private readonly assets: Assets,
    private readonly playback: Playback,
    private readonly preview: Preview,
    private readonly fonts: FontManager,
    private readonly view: CanvasView,
    private readonly hydrator: Hydrator,
    private readonly session: Session,
  ) {}

  get current(): Readonly<CurrentProject> | null {
    return this.open_;
  }
  /** The open project has unsaved changes. */
  get dirty(): boolean {
    return !!this.open_ && this.docs.json() !== this.savedJson;
  }
  /** Sets the project the document belongs to and what it holds (null = none). */
  setCurrent(p: CurrentProject | null, savedJson = ''): void {
    this.open_ = p;
    this.savedJson = savedJson;
  }
  async refresh(): Promise<void> {
    this.list = await this.store.list().catch(() => []);
    this.onList();
  }

  private async thumbOf(d: DocState): Promise<string> {
    const img = await this.preview.engine.renderThumb(d);
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    c.getContext('2d')!.putImageData(img, 0, 0);
    return c.toDataURL('image/jpeg', 0.8);
  }
  /** Font-file families the document's text layers use. */
  fontsOf(d: DocState): string[] {
    return [...new Set(d.layers.filter((l) => l.text && this.fonts.files.includes(l.text.font)).map((l) => l.text!.font))];
  }
  private defaultName(): string {
    const first = this.docs.doc.layers.find((l) => !l.text)?.name;
    return first ? `${first}`.slice(0, 60) : `Proyecto ${this.list.length + 1}`;
  }
  /**
   * `doc` (a copy) as a project record. Projects hold stills: each video / GIF layer becomes its
   * current frame, at full resolution (`frozen` = how many).
   */
  private async record(doc: DocState, meta: { name: string; id?: string; created?: number }): Promise<{ rec: ProjectRecord; frozen: number }> {
    const frozen = await this.playback.freeze(doc);
    const now = Date.now();
    const thumb = await this.thumbOf(doc);
    return { rec: { v: PROJECT_VERSION, id: newId('P'), created: now, ...meta, updated: now, thumb, layers: doc.layers.length, doc, fonts: this.fontsOf(doc) }, frozen };
  }

  /** Saves the document: into its project (asNew = false) or as a new project. */
  async save(asNew: boolean): Promise<void> {
    if (this.docs.isEmpty) return toast('No hay nada que guardar: importa una imagen primero');
    if (!this.store.available) return toast('Este navegador no permite guardar proyectos');
    const json = this.docs.json();
    const snapshot = cloneDoc(this.docs.doc);
    const open = this.open_;
    const existing = !asNew && open ? await this.store.get(open.id) : null;
    const { rec, frozen } = await this.record(
      snapshot,
      existing ? { id: existing.id, name: existing.name, created: existing.created } : { name: asNew && open ? `${open.name} (2)`.slice(0, 80) : this.defaultName() },
    );
    try {
      await this.store.save(rec, this.assets.source, this.fonts.fileOf);
    } catch (err) {
      return toast(`No se pudo guardar el proyecto: ${(err as Error).message}`);
    }
    this.setCurrent({ id: rec.id, name: rec.name }, json);
    this.session.schedule();
    await this.refresh();
    this.onCurrent();
    this.view.flash();
    const what = frozen ? ` · fotograma ${formatTime(this.playback.target()?.player.time ?? 0)}` : '';
    toast((existing ? `Proyecto «${rec.name}» guardado` : `Guardado como proyecto «${rec.name}»`) + what);
  }

  /** Loads the stored fonts a project needs. */
  private async loadFonts(families: string[], get: (f: string) => Promise<Blob | undefined>): Promise<void> {
    for (const f of families) {
      if (this.fonts.files.includes(f)) continue;
      const b = await get(f);
      if (b && (await this.fonts.restoreFile(f, b))) this.session.addFont(f, b);
    }
  }
  async open(id: string): Promise<void> {
    const p = await this.store.load(id).catch(() => null);
    if (!p) {
      toast('Ese proyecto ya no existe');
      return this.refresh();
    }
    await this.loadFonts(p.rec.fonts, p.font);
    const { doc, missing } = await this.hydrator.hydrate(cloneDoc(p.rec.doc), p.blob);
    if (!doc.layers.length && p.rec.doc.layers.length) return toast('No se pudo abrir: faltan las imágenes del proyecto');
    this.docs.replace(doc);
    this.setCurrent({ id: p.rec.id, name: p.rec.name }, missing ? '' : this.docs.json());
    this.view.fit();
    this.onCurrent();
    this.onList();
    toast(missing ? `Proyecto abierto, pero faltan ${missing} imagen${missing === 1 ? '' : 'es'}` : `Proyecto «${p.rec.name}» abierto`);
  }
  /** Opens an exported project file (it is also saved with the others). */
  async openFile(f: File): Promise<void> {
    try {
      const { rec, images, fonts } = await parseProjectFile(await f.text());
      // Never overwrite a different project that happens to have the same id.
      if (await this.store.get(rec.id)) rec.id = newId('P');
      rec.updated = Date.now();
      for (const [family, b] of fonts) this.fonts.keepFile(family, b);
      await this.store.save(rec, (k) => images.get(k) ?? this.assets.source(k), this.fonts.fileOf);
      await this.refresh();
      await this.open(rec.id);
    } catch (err) {
      toast(`No se pudo abrir el archivo: ${(err as Error).message}`);
    }
  }
  /** New empty document (undoable; the saved projects are kept). */
  readonly newDocument = (): void => {
    const { doc } = this.docs;
    if (!doc.layers.length) return;
    this.setCurrent(null);
    this.docs.replace({ ...emptyDoc(), bg: doc.bg, transparent: doc.transparent });
    toast('Documento nuevo (Ctrl+Z lo deshace)');
  };

  async rename(id: string, name: string): Promise<void> {
    await this.store.rename(id, name);
    if (this.open_?.id === id) this.open_.name = name;
    this.onCurrent();
    this.session.schedule();
  }
  async remove(id: string): Promise<void> {
    const name = this.list.find((p) => p.id === id)?.name ?? '';
    await this.store.remove(id);
    if (this.open_?.id === id) this.open_ = null;
    this.onCurrent();
    this.session.schedule();
    await this.refresh();
    toast(`Proyecto «${name}» eliminado`);
  }

  /* ---- export ---- */
  /**
   * Archivo → Exportar como ▸ Proyecto: the open document as a `.tek` file, straight to disk
   * (download or the browser's save location). Like a saved project, video / GIF layers keep
   * their current frame. Nothing is written to the browser's database.
   */
  async exportCurrent(): Promise<void> {
    if (this.docs.isEmpty) return toast('No hay nada que exportar: importa una imagen primero');
    try {
      const { rec } = await this.record(cloneDoc(this.docs.doc), this.open_ ?? { name: this.defaultName() });
      const blob = await buildProjectFile(rec, this.assets.source, this.fonts.fileOf);
      download(blob, projectFileName(rec.name));
      toast(`Proyecto «${rec.name}» exportado · ${(blob.size / 1e6).toFixed(1)} MB (ábrelo con Archivo → Abrir)`);
    } catch (err) {
      toast(`No se pudo exportar el proyecto: ${(err as Error).message}`);
    }
  }
  async exportFile(id: string): Promise<void> {
    try {
      const blob = await this.store.exportFile(id);
      download(blob, projectFileName(this.list.find((p) => p.id === id)?.name ?? 'proyecto'));
      toast('Proyecto exportado (ábrelo luego con el botón de abrir archivo)');
    } catch (err) {
      toast(`No se pudo exportar: ${(err as Error).message}`);
    }
  }
  /** Downloads a saved project as a full-resolution PNG, without opening it. */
  async exportPng(id: string): Promise<void> {
    const p = await this.store.load(id);
    if (!p) return toast('Ese proyecto ya no existe');
    await this.loadFonts(p.rec.fonts, p.font);
    const { doc } = await this.hydrator.hydrate(cloneDoc(p.rec.doc), p.blob);
    if (!doc.layers.length) return toast('Importa una imagen primero');
    const progress = byId('progress');
    progress.hidden = false;
    try {
      const { blob, w, h } = await this.preview.engine.exportFull(doc, 'image/png', (m) => (byId('progress-msg').textContent = `Renderizando · ${m}…`));
      download(blob, `circuitek-${Date.now().toString(36)}.png`);
      toast(`Exportado ${w}×${h} · ${(blob.size / 1e6).toFixed(1)} MB`);
    } catch (err) {
      toast(`Error al exportar: ${(err as Error).message}`);
    } finally {
      progress.hidden = true;
    }
  }
}
