/** The Proyectos panel: cards of the saved projects, and the name of the open one in the bar. */
import { PROJECT_ACCEPT } from '../projects';
import { byId, escapeHtml, hiddenFileInput } from '../ui/dom';
import { ico } from '../ui/icons';
import type { DocumentStore } from './document';
import type { ProjectManager } from './projectmanager';

const DELETE_TITLE = 'Eliminar proyecto';
const dateFmt = new Intl.DateTimeFormat('es', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export class ProjectsPanel {
  /** Opens the file dialog for an exported project. */
  readonly pickFile: () => void;
  /** Projects whose delete button waits for the second click, with its timer. */
  private readonly deleteArmed = new Map<string, number>();

  constructor(private readonly docs: DocumentStore, private readonly projects: ProjectManager) {
    projects.onList = () => this.render();
    projects.onCurrent = () => this.syncLabel();
    const grid = byId('project-grid');
    grid.addEventListener('click', (e) => this.onClick(e));
    grid.addEventListener('dblclick', (e) => {
      const t = e.target as HTMLElement;
      const card = t.closest<HTMLElement>('.pcard');
      if (card && t.closest('.pcard-name')) this.renameInline(card);
    });
    this.pickFile = hiddenFileInput(PROJECT_ACCEPT, (f) => void projects.openFile(f));
    byId('btn-save').addEventListener('click', () => void projects.save(false));
    byId('btn-save-new').addEventListener('click', () => void projects.save(true));
    byId('btn-project-import').addEventListener('click', this.pickFile);
  }

  render(): void {
    const { list, current } = this.projects;
    const g = byId('project-grid');
    byId('projects').classList.toggle('empty', list.length === 0);
    byId('project-count').textContent = list.length ? String(list.length) : '';
    if (!list.length) {
      g.innerHTML = '<p class="projects-empty">Sin proyectos guardados. <b>Ctrl+S</b> guarda el documento; <b>Capturar</b> (cámara, o Espacio sin vídeo) guarda una captura como proyecto nuevo.</p>';
      return;
    }
    g.innerHTML = list
      .map(
        (p) => `
    <article class="pcard${current?.id === p.id ? ' current' : ''}" data-id="${escapeHtml(p.id)}">
      <button class="pcard-img" data-open aria-label="Abrir ${escapeHtml(p.name)}" title="Abrir el proyecto">${p.thumb ? `<img src="${p.thumb}" alt="" draggable="false">` : ''}</button>
      <div class="pcard-meta">
        <span class="pcard-name" title="${escapeHtml(p.name)} · doble clic para renombrar">${escapeHtml(p.name)}</span>
        <small>${p.layers} capa${p.layers === 1 ? '' : 's'} · ${dateFmt.format(p.updated)}</small>
      </div>
      <div class="pcard-acts">
        <button data-png aria-label="Descargar PNG de ${escapeHtml(p.name)}" title="Descargar PNG a resolución completa">${ico('download')}</button>
        <button data-export aria-label="Exportar archivo de ${escapeHtml(p.name)}" title="Exportar archivo .tek (proyecto completo)">${ico('file-down')}</button>
        <button data-del class="danger" aria-label="Eliminar ${escapeHtml(p.name)}" title="${DELETE_TITLE}">${ico('trash')}</button>
      </div>
    </article>`,
      )
      .join('');
  }

  syncLabel(): void {
    const { current, dirty } = this.projects;
    const unsaved = !this.docs.isEmpty;
    const el = byId('project-current');
    el.textContent = current ? current.name : unsaved ? 'sin guardar' : '';
    el.classList.toggle('dirty', dirty || (!current && unsaved));
    el.title = current ? (dirty ? 'Cambios sin guardar (Ctrl+S)' : 'Guardado') : 'Documento sin guardar (Ctrl+S)';
  }

  private onClick(e: Event): void {
    const t = e.target as HTMLElement;
    const card = t.closest<HTMLElement>('.pcard');
    if (!card) return;
    const id = card.dataset.id!;
    const del = t.closest<HTMLElement>('[data-del]');
    if (t.closest('[data-open]')) void this.projects.open(id);
    else if (t.closest('[data-png]')) void this.projects.exportPng(id);
    else if (t.closest('[data-export]')) void this.projects.exportFile(id);
    else if (del) this.deleteClick(id, del);
  }
  /** Two clicks to delete (no dialog): the first one arms the button for 3 s. */
  private deleteClick(id: string, button: HTMLElement): void {
    const armed = this.deleteArmed.get(id);
    if (armed === undefined) {
      button.classList.add('armed');
      button.title = 'Pulsa otra vez para eliminar';
      this.deleteArmed.set(id, window.setTimeout(() => {
        this.deleteArmed.delete(id);
        button.classList.remove('armed');
        button.title = DELETE_TITLE;
      }, 3000));
      return;
    }
    clearTimeout(armed);
    this.deleteArmed.delete(id);
    void this.projects.remove(id);
  }

  private renameInline(card: HTMLElement): void {
    const id = card.dataset.id!;
    const label = card.querySelector<HTMLElement>('.pcard-name');
    const meta = this.projects.list.find((p) => p.id === id);
    if (!label || !meta) return;
    const input = document.createElement('input');
    input.className = 'pcard-name-input';
    input.value = meta.name;
    input.maxLength = 80;
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Nombre del proyecto');
    label.replaceWith(input);
    input.focus();
    input.select();
    let done = false;
    const finish = async (commit: boolean) => {
      if (done) return;
      done = true;
      const name = input.value.trim().slice(0, 80);
      if (commit && name && name !== meta.name) await this.projects.rename(id, name);
      await this.projects.refresh();
    };
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') void finish(true);
      else if (e.key === 'Escape') void finish(false);
    });
    input.addEventListener('blur', () => void finish(true));
  }
}
