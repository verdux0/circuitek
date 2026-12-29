/** Saves the active layer's effects (and layer style) as a preset file, and loads them back. */
import { getLayer } from '../doc';
import { download } from '../export/save';
import { addedEffects, cloneStyle } from '../layerstyle';
import { parsePresetFile, sanitizeState, toPresetFile } from '../model';
import { byId, onFiles } from '../ui/dom';
import { toast } from '../ui/toast';
import type { DocumentStore } from './document';

function savePreset(store: DocumentStore): void {
  const { fx } = store;
  const style = store.fxLayer?.style;
  const name = `circuitek-${fx.seed}`;
  const preset = toPresetFile(name, fx, style && addedEffects(style).length ? style : undefined);
  download(new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' }), `${name}.json`);
}

async function loadPreset(store: DocumentStore, f: File): Promise<void> {
  try {
    const { name, state, style } = parsePresetFile(await f.text());
    const target = store.fxLayer;
    if (!target) return toast('Importa una imagen primero');
    // Effects and (when the file has one) layer style: one undo step.
    store.editDoc((d) => {
      const l = getLayer(d, target.id);
      if (!l) return;
      l.fx = sanitizeState(state);
      if (style) l.style = cloneStyle(style);
    }, 'once');
    toast(`Preset cargado: ${name}`);
  } catch {
    toast('Ese archivo no es un preset válido');
  }
}

export function initPresetFiles(store: DocumentStore): void {
  const input = byId<HTMLInputElement>('preset-file');
  byId('btn-preset-save').addEventListener('click', () => savePreset(store));
  byId('btn-preset-load').addEventListener('click', () => input.click());
  onFiles(input, ([f]) => void loadPreset(store, f));
}
