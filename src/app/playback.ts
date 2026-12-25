/**
 * Everything that moves: the effects clock, the players of the video / GIF layers (they follow
 * the document) and the timeline that drives them together.
 */
import { fxTargetId, getLayer, type DocState, type Layer } from '../doc';
import { AnimClock } from '../media/animclock';
import { GifPlayer, VideoPlayer, type MediaPlayer } from '../media/player';
import { Timeline } from '../media/timeline';
import { toast } from '../ui/toast';
import type { Assets } from './assets';
import type { DocumentStore } from './document';

type MediaType = 'video' | 'gif';

export class Playback {
  /** Video / GIF players by bitmap key (the bitmap under the same key is the poster frame). */
  readonly players = new Map<string, MediaPlayer>();
  /**
   * Clock of the effects animation. Every layer is animated (stills, text, videos and GIFs alike);
   * the clock starts paused on the base state and, while it shows a frame, every layer renders
   * frame N through the same stateAtFrame as the exports. A GIF's own frames never drive it.
   */
  readonly anim = new AnimClock();
  /** One transport for everything that moves: the effects clock plus every video / GIF. */
  private readonly timeline = new Timeline(this.anim, () => this.ordered());
  private readonly opening = new Set<string>();
  private reducedMotionAsk = 0;
  /** There is a new frame to draw. */
  onFrame: () => void = () => {};
  /** Something the media bar shows has changed. */
  onStatus: () => void = () => {};

  constructor(private readonly store: DocumentStore, private readonly assets: Assets) {
    this.anim.allowMotion = () => this.allowMotion();
    this.anim.onFrame = () => {
      this.onFrame();
      this.onStatus();
    };
    this.anim.onState = () => this.onStatus();
    window.addEventListener('pagehide', (e) => {
      if (e.persisted) return this.players.forEach((p) => p.pause());
      this.players.forEach((p) => p.dispose());
      this.players.clear();
    });
  }

  private allowMotion(): boolean {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    // Never starts by itself; with reduced motion only a second, explicit ▶ within 5 s plays it.
    if (Date.now() - this.reducedMotionAsk < 5000) return true;
    this.reducedMotionAsk = Date.now();
    toast('Tu sistema pide reducir el movimiento: la animación no arranca. Pulsa ▶ otra vez en 5 s si quieres verla igualmente.');
    return false;
  }

  /** Opens a player for a file and wires it to the render loop and the media bar. */
  async open(blob: Blob, kind: MediaType): Promise<MediaPlayer> {
    const p: MediaPlayer = kind === 'video' ? await VideoPlayer.open(blob, this.assets.maxSize) : await GifPlayer.open(blob, this.assets.maxSize);
    p.onFrame = () => this.onFrame();
    p.onState = () => this.onStatus();
    return p;
  }

  /** Players follow the document: closed when no layer uses them, reopened (undo) from the stored file. */
  sync(): void {
    const { layers } = this.store.doc;
    const want = new Map<string, MediaType>();
    for (const l of layers) if (l.media) want.set(l.src, l.media.kind);
    for (const [k, p] of this.players) {
      if (want.has(k)) continue;
      p.dispose();
      this.players.delete(k);
    }
    for (const [k, kind] of want) if (!this.players.has(k) && !this.opening.has(k)) void this.reopen(k, kind);
    this.onStatus();
    if (this.anim.current !== undefined && !layers.length) this.anim.stop();
  }
  private async reopen(k: string, kind: MediaType): Promise<void> {
    const b = this.assets.file(k);
    if (!b) return;
    this.opening.add(k);
    try {
      const p = await this.open(b, kind);
      if (this.store.doc.layers.some((l) => l.src === k && l.media) && !this.players.has(k)) {
        this.players.set(k, p);
        this.onFrame();
        this.onStatus();
      } else p.dispose();
    } catch (err) {
      toast(`No se pudo reabrir el ${kind === 'gif' ? 'GIF' : 'vídeo'}: ${(err as Error).message}`);
    } finally {
      this.opening.delete(k);
    }
  }

  /**
   * Players for the media bar, primary first: the selected layer's, else the effects target's,
   * else document order. The primary one gives the bar its time and length.
   */
  ordered(): MediaPlayer[] {
    const { doc } = this.store;
    const first = [getLayer(doc, doc.active), getLayer(doc, fxTargetId(doc))].find((l) => l?.media && this.players.has(l.src));
    const out: MediaPlayer[] = [];
    const add = (k: string) => {
      const p = this.players.get(k);
      if (p && !out.includes(p)) out.push(p);
    };
    if (first) add(first.src);
    for (const l of doc.layers) if (l.media) add(l.src);
    return out;
  }
  /** What the media bar drives (null without layers): the timeline, and the layer whose effects it shows. */
  target(): { layer: Layer; player: Timeline } | null {
    const { doc } = this.store;
    const layer = getLayer(doc, fxTargetId(doc)) ?? doc.layers[0];
    if (!layer) return null;
    this.anim.w = doc.w;
    this.anim.h = doc.h;
    return { layer, player: this.timeline };
  }
  readonly toggle = (): void => {
    const t = this.target();
    if (!t) return;
    if (t.player.playing) t.player.pause();
    else void t.player.play();
  };
  pause(): void {
    this.timeline.pause();
  }
  /** Pauses every player and the clock (exports render their own frames). */
  pauseAll(): void {
    this.players.forEach((p) => p.pause());
    this.anim.pause();
  }

  /** Turns each animated layer of `d` into a still of its current frame (projects); returns how many. */
  async freeze(d: DocState): Promise<number> {
    let n = 0;
    for (const l of d.layers) {
      if (!l.media) continue;
      const p = this.players.get(l.src);
      if (p) {
        l.src = this.assets.add(await this.assets.fit(await p.snapshot()), l.name);
        n++;
      }
      delete l.media;
    }
    return n;
  }
}
