/** «Recortar vídeo…»: the time range of a video layer. */
import { getLayer, type Layer } from '../doc';
import type { MediaPlayer } from '../media/player';
import type { TrimResult } from '../media/trim';
import { formatTime } from '../media/timing';
import { toast } from '../ui/toast';
import { trimDialog } from '../ui/trimdialog';
import type { Assets } from './assets';
import type { DocumentStore } from './document';
import type { Playback } from './playback';

export class VideoTrim {
  constructor(
    private readonly store: DocumentStore,
    private readonly assets: Assets,
    private readonly playback: Playback,
    private readonly closeText: () => void,
  ) {}

  /** The selected layer or, if it is not a video, the only video of the document. */
  private target(): Layer | undefined {
    const a = this.store.active;
    if (a?.media?.kind === 'video') return a;
    const v = this.store.doc.layers.filter((l) => l.media?.kind === 'video');
    return v.length === 1 ? v[0] : undefined;
  }
  /** Why there is nothing to trim right now (null = it can be done). */
  whyNot(): string | null {
    const l = this.target();
    if (!l) return this.store.doc.layers.some((x) => x.media?.kind === 'video') ? 'Selecciona la capa de vídeo que quieres recortar' : 'No hay ninguna capa de vídeo';
    if (l.locked) return 'Capa bloqueada';
    if (!this.assets.file(l.src)) return 'No está el archivo original del vídeo';
    const p = this.playback.players.get(l.src);
    if (!p) return 'El vídeo todavía se está abriendo';
    return p.duration > 0 ? null : 'No se conoce la duración del vídeo';
  }
  readonly open = (): void => {
    const why = this.whyNot();
    if (why) return toast(why);
    const layer = { ...this.target()! };
    const p = this.playback.players.get(layer.src)!;
    this.closeText();
    this.playback.pause();
    trimDialog({
      blob: this.assets.file(layer.src)!,
      duration: p.duration,
      fps: p.fps,
      time: p.time,
      muted: p.muted,
      volume: p.volume,
      apply: (r) => this.apply(layer, p, r),
    });
  };
  /** `old` = the player of the whole video; `layer` as it was when the dialog opened. */
  private async apply({ id, src, name }: Layer, old: MediaPlayer, r: TrimResult): Promise<void> {
    const next = await this.playback.open(r.blob, 'video');
    // A new source under a new key: undo brings back the whole video, and other layers that
    // share the original keep it.
    const key = this.assets.add(await this.assets.fit(await createImageBitmap(next.poster)), name, r.blob);
    const l = getLayer(this.store.doc, id);
    if (!l || l.locked || l.src !== src) {
      next.dispose();
      this.assets.remove(key);
      return toast('La capa ha cambiado: no se ha recortado');
    }
    next.loop = old.loop;
    next.speed = old.speed;
    next.volume = old.volume;
    next.muted = old.muted;
    this.playback.players.set(key, next);
    this.store.editDoc((d) => {
      getLayer(d, id)!.src = key;
    }, 'once');
    toast(`Vídeo recortado a ${formatTime(next.duration)}${r.audioLost ? ' (sin audio: este navegador no puede recodificarlo)' : ''}`);
  }
}
