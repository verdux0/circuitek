/** Brings back the last session when the page loads, then lets the session start saving. */
import { newId, sanitizeDoc } from '../doc';
import { PROJECT_VERSION, type ProjectRecord } from '../projects';
import type { SavedShot, Session } from '../session';
import { toast } from '../ui/toast';
import type { DocumentStore } from './document';
import type { FontManager } from './fontmanager';
import type { Hydrator } from './hydrate';
import type { ProjectManager } from './projectmanager';

export class SessionRestorer {
  /** Gallery shots of older versions, kept in the session until moved into projects. */
  shots: SavedShot[] = [];

  constructor(
    private readonly session: Session,
    private readonly docs: DocumentStore,
    private readonly fonts: FontManager,
    private readonly hydrator: Hydrator,
    private readonly projects: ProjectManager,
    private readonly fitView: () => void,
  ) {}

  async run(): Promise<void> {
    const { session } = this;
    try {
      await this.load();
    } catch (e) {
      console.warn('No se pudo recuperar la sesión', e);
    }
    await this.projects.refresh();
    this.projects.onCurrent();
    session.ready = true;
    session.onError = (m) => toast(`No se pudo guardar la sesión: ${m}`);
    // Ask the browser not to evict the stored session under storage pressure.
    void navigator.storage?.persist?.().catch(() => false);
    session.schedule();
  }

  private async load(): Promise<void> {
    const r = await this.session.load();
    if (!r) return;
    for (const [family, blob] of r.fonts) await this.fonts.restoreFile(family, blob);
    await this.restoreProject(r.data.project);
    await this.migrateShots(r.data.shots, r.blobs);
    const { doc } = await this.hydrator.hydrate(sanitizeDoc(r.data.doc), (k) => r.blobs.get(k));
    if (!doc.layers.length) return;
    this.docs.restore(doc);
    this.fitView();
    toast(`Sesión recuperada · ${doc.layers.length} capa${doc.layers.length === 1 ? '' : 's'}`);
  }
  /** The project the session's document belonged to, if it is still saved (what it holds feeds the unsaved-changes dot). */
  private async restoreProject(p: { id: string; name: string } | null | undefined): Promise<void> {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') return;
    const rec = await this.projects.store.get(p.id).catch(() => null);
    if (rec) this.projects.setCurrent({ id: p.id, name: rec.name }, JSON.stringify(rec.doc));
  }
  /** Gallery shots of previous versions become projects (kept in the session until that works). */
  private async migrateShots(raw: unknown, blobs: Map<string, Blob>): Promise<void> {
    const list = Array.isArray(raw) ? raw : [];
    const keep: SavedShot[] = [];
    let n = 0;
    for (const sh of list.slice().reverse()) {
      const thumb = typeof sh?.thumb === 'string' && sh.thumb.startsWith('data:image/') ? sh.thumb : '';
      const d = sanitizeDoc(sh?.doc);
      if (!d.layers.length) continue;
      const now = Date.now() + n;
      const rec: ProjectRecord = { v: PROJECT_VERSION, id: newId('P'), name: `Captura ${++n}`, created: now, updated: now, thumb, layers: d.layers.length, doc: d, fonts: this.projects.fontsOf(d) };
      try {
        await this.projects.store.save(rec, (k) => blobs.get(k), this.fonts.fileOf);
      } catch {
        keep.push({ doc: d, thumb });
      }
    }
    this.shots = keep;
    if (n > keep.length) toast(`${n - keep.length} capturas antiguas convertidas en proyectos`);
  }
}
