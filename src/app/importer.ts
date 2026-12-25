/** Files → new layers (images, animated GIFs, videos). */
import { inOrder } from '../async';
import { emptyDoc, insertAboveActive, makeLayer, type Layer } from '../doc';
import { mediaKind } from '../media/player';
import { makeSampleImage } from '../sample';
import { byId, onFiles } from '../ui/dom';
import { toast } from '../ui/toast';
import { MAX_DECODING, type Assets, type FittedBitmap } from './assets';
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
    // Images are decoded a few at a time; the layers go in one by one, in the order of the files.
    for await (const { f, kind, image } of inOrder(files, MAX_DECODING, (file) => this.read(file))) {
      if (!kind) continue;
      known++;
      const name = f instanceof File ? f.name.replace(/\.[^.]+$/, '') : kind === 'video' ? 'vídeo pegado' : 'imagen pegada';
      try {
        if (kind === 'image') {
          if (!image) throw new Error('not decodable');
          this.insertImage(image, name, f);
        } else await this.addMedia(f, kind, name);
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

  /** What a file is and, for an image, its pixels (null: it cannot be decoded). */
  private async read(f: File | Blob): Promise<{ f: File | Blob; kind: Awaited<ReturnType<typeof mediaKind>>; image: FittedBitmap | null }> {
    const kind = await mediaKind(f as File).catch(() => null);
    return { f, kind, image: kind === 'image' ? await this.assets.decode(f).catch(() => null) : null };
  }

  /** Adds an image as a new layer above the active one (`replace` = as the only layer of a new canvas). */
  async addImage(bmp: ImageBitmap, name: string, file?: Blob, replace = false): Promise<Layer> {
    return this.insertImage(await this.assets.fit(bmp), name, file, replace);
  }
  private insertImage(image: FittedBitmap, name: string, file?: Blob, replace = false): Layer {
    return this.insertLayer(this.assets.add(image, name, file), image.w, image.h, name, undefined, replace);
  }
  private async addMedia(f: Blob, kind: 'video' | 'gif', name: string): Promise<Layer> {
    const player = await this.playback.open(f, kind);
    // The poster is a copy: the player closes its own bitmap when disposed.
    const poster = await this.assets.fit(await createImageBitmap(player.poster));
    const key = this.assets.add(poster, name, f);
    this.playback.players.set(key, player);
    // Starts paused, like every layer: ▶ in the media bar plays it with the effects.
    return this.insertLayer(key, poster.w, poster.h, name, { kind });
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
