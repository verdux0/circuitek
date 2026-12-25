/** Files → new layers (images, animated GIFs, videos). */
import { emptyDoc, insertAboveActive, makeLayer, type Layer } from '../doc';
import { mediaKind } from '../media/player';
import { makeSampleImage } from '../sample';
import { byId, onFiles } from '../ui/dom';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { DocumentStore } from './document';
import type { Playback } from './playback';

export class Importer {
  private readonly input = byId<HTMLInputElement>('file');

  /** `fitView` frames a document that has just got its size. */
  constructor(
    private readonly store: DocumentStore,
    private readonly assets: Assets,
    private readonly playback: Playback,
    private readonly fitView: () => void,
  ) {
    onFiles(this.input, (files) => void this.importFiles(files));
    byId('btn-empty').addEventListener('click', this.pickFiles);
    byId('btn-sample').addEventListener('click', async () => {
      await this.addImage(await makeSampleImage(), 'Carta de ajuste');
    });
  }
  /** Opens the file dialog. */
  readonly pickFiles = (): void => this.input.click();

  /** Imports one or more files; each one becomes a new layer. */
  async importFiles(files: (File | Blob)[]): Promise<void> {
    let ok = 0;
    let known = 0;
    let last = '';
    for (const f of files) {
      const kind = await mediaKind(f as File).catch(() => null);
      if (!kind) continue;
      known++;
      const name = f instanceof File ? f.name.replace(/\.[^.]+$/, '') : kind === 'video' ? 'vídeo pegado' : 'imagen pegada';
      try {
        if (kind === 'image') await this.addImage(await createImageBitmap(f, { imageOrientation: 'from-image' }), name, f);
        else await this.addMedia(f, kind, name);
        last = kind;
        ok++;
      } catch (err) {
        // Never fail silently: say which file and why (codec, size, damaged…).
        const why = kind === 'image' ? '¿formato no soportado?' : (err as Error).message;
        toast(`No se pudo abrir «${name}»: ${why}`);
        await new Promise((r) => setTimeout(r, ok || known > 1 ? 2600 : 0));
      }
    }
    if (!known) return toast('Eso no es una imagen, un GIF ni un vídeo');
    const { doc } = this.store;
    if (ok === 1 && last !== 'image') toast(`${last === 'gif' ? 'GIF' : 'Vídeo'} añadido · Espacio = play/pausa`);
    else if (ok === 1) toast(`Capa añadida · lienzo ${doc.w}×${doc.h}`);
    else if (ok > 1) toast(`${ok} capas añadidas`);
  }

  /** Adds an image as a new layer above the active one (`replace` = as the only layer of a new canvas). */
  async addImage(bmp: ImageBitmap, name: string, file?: Blob, replace = false): Promise<Layer> {
    const { key, w, h } = await this.assets.add(bmp, name, file);
    return this.insertLayer(key, w, h, name, undefined, replace);
  }
  private async addMedia(f: Blob, kind: 'video' | 'gif', name: string): Promise<Layer> {
    const player = await this.playback.open(f, kind);
    // The poster is a copy: the player closes its own bitmap when disposed.
    const { key, w, h } = await this.assets.add(await createImageBitmap(player.poster), name, f);
    this.playback.players.set(key, player);
    // Starts paused, like every layer: ▶ in the media bar plays it with the effects.
    return this.insertLayer(key, w, h, name, { kind });
  }

  /** Adds a bitmap-backed layer above the active one (the first layer sets the canvas size). */
  private insertLayer(key: string, w: number, h: number, name: string, media?: Layer['media'], replace = false): Layer {
    const first = replace || this.store.isEmpty;
    let layer!: Layer;
    this.store.editDoc((d) => {
      if (first) Object.assign(d, emptyDoc(), { w, h, bg: d.bg, transparent: d.transparent });
      layer = { ...makeLayer(d, key, w, h, name), fx: this.store.newLayerFx() };
      if (media) layer.media = media;
      insertAboveActive(d, layer);
    }, 'once');
    if (first) this.fitView();
    return layer;
  }
}
