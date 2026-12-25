/** The playback bar: drives the effects clock and the videos / GIFs together (see Playback). */
import type { Layer } from '../doc';
import { SPEEDS, formatTime, spokenTime } from '../media/timing';
import type { Timeline } from '../media/timeline';
import { encParams, motionFrames } from '../model';
import { byId } from '../ui/dom';
import { ico } from '../ui/icons';
import type { Playback } from './playback';
import type { Preview } from './preview';

/** Changes a button's icon only when it is another one (this runs on every frame). */
function setIcon(b: HTMLElement, icon: string): void {
  if (b.dataset.icon === icon) return;
  b.dataset.icon = icon;
  b.innerHTML = ico(icon);
}

export class MediaBar {
  private readonly bar = byId('media-bar');
  private readonly play = byId<HTMLButtonElement>('mb-play');
  private readonly seek = byId<HTMLInputElement>('mb-seek');
  private readonly time = byId('mb-time');
  private readonly speed = byId<HTMLSelectElement>('mb-speed');
  private readonly loop = byId<HTMLButtonElement>('mb-loop');
  private readonly mute = byId<HTMLButtonElement>('mb-mute');
  private readonly vol = byId<HTMLInputElement>('mb-vol');
  private readonly note = byId('mb-note');
  private readonly kind = byId('mb-kind');
  /** The user is dragging the position slider. */
  private scrubbing = false;
  private dirty = false;

  constructor(private readonly playback: Playback, private readonly preview: Preview) {
    this.speed.innerHTML = SPEEDS.map((v) => `<option value="${v}">${String(v).replace('.', ',')}×</option>`).join('');
    playback.onStatus = () => this.touch();
    this.play.addEventListener('click', playback.toggle);
    byId('mb-prev').addEventListener('click', () => playback.target()?.player.step(-1));
    byId('mb-next').addEventListener('click', () => playback.target()?.player.step(1));
    this.seek.addEventListener('pointerdown', () => { this.scrubbing = true; });
    for (const t of ['pointerup', 'pointercancel', 'change']) {
      this.seek.addEventListener(t, () => {
        this.scrubbing = false;
        this.touch();
      });
    }
    this.seek.addEventListener('input', () => playback.target()?.player.seek(Number(this.seek.value)));
    this.speed.addEventListener('change', () => this.change((p) => { p.speed = Number(this.speed.value); }));
    this.loop.addEventListener('click', () => this.change((p) => { p.loop = !p.loop; }));
    this.mute.addEventListener('click', () => this.change((p) => { p.muted = !p.muted; }));
    this.vol.addEventListener('input', () =>
      this.change((p) => {
        const v = Number(this.vol.value) / 100;
        p.volume = v;
        p.muted = v === 0;
      }));
  }
  private change(fn: (p: Timeline) => void): void {
    const t = this.playback.target();
    if (t) fn(t.player);
    this.touch();
  }

  /** The bar is out of date: it is redrawn once, with the next render or animation frame. */
  touch(): void {
    this.dirty = true;
    if (!this.preview.pending) requestAnimationFrame(() => this.flush());
  }
  flush(): void {
    if (this.dirty) this.sync();
  }

  /** Pushes the target player's state into the bar (cheap: runs once per rendered frame at most). */
  private sync(): void {
    this.dirty = false;
    const t = this.playback.target();
    this.bar.hidden = !t;
    document.body.classList.toggle('has-media', !!t);
    if (!t) return;
    /** Nothing but the effects animation moves. */
    const still = t.player.kind === 'anim';
    this.syncTransport(t.player, t.layer, still);
    this.syncSound(t.player);
    this.syncNote(t.player, t.layer, still);
  }
  private syncTransport(p: Timeline, l: Layer, still: boolean): void {
    const { anim } = this.playback;
    const { playing } = p;
    setIcon(this.play, playing ? 'pause' : 'play');
    this.play.setAttribute('aria-label', playing ? 'Pausa' : 'Reproducir');
    this.play.title = still ? 'Reproducir / pausar la animación de los efectos (Espacio)' : 'Reproducir / pausar los efectos y el vídeo / GIF (Espacio)';
    this.play.classList.toggle('pressed', playing);
    this.bar.dataset.kind = p.kind;
    if (l.fx) anim.configure(l.fx.motion.fps, motionFrames(l.fx.motion));
    const fxPos = anim.current === undefined ? 'EN PAUSA' : `${anim.current + 1}/${anim.loopFrames}`;
    this.kind.textContent = still ? `ANIMACIÓN · ${fxPos}` : `${p.kind === 'gif' ? 'GIF' : 'VÍDEO'} ${p.w}×${p.h} · EFECTOS ${fxPos}`;
    const d = p.duration;
    this.seek.max = String(d || 0);
    if (!this.scrubbing) this.seek.value = String(p.time);
    this.seek.disabled = !d;
    this.seek.setAttribute('aria-valuetext', `${spokenTime(p.time)} de ${spokenTime(d)}`);
    this.time.textContent = `${formatTime(p.time)} / ${formatTime(d)}`;
    const sp = String(p.speed);
    if (this.speed.value !== sp) this.speed.value = sp;
    this.loop.setAttribute('aria-pressed', String(p.loop));
    this.loop.classList.toggle('pressed', p.loop);
    this.loop.disabled = still;
    this.loop.title = still ? 'La animación siempre es un bucle perfecto' : 'Bucle';
  }
  private syncSound(p: Timeline): void {
    const audio = p.kind === 'video' && p.hasAudio !== false;
    this.mute.disabled = !audio;
    this.vol.disabled = !audio;
    this.mute.title = audio ? 'Silenciar / activar sonido (M)' : p.kind === 'video' ? 'Este vídeo no tiene audio' : 'Sin sonido';
    setIcon(this.mute, p.muted || !audio ? 'volume-x' : 'volume');
    this.mute.setAttribute('aria-label', p.muted ? 'Activar sonido' : 'Silenciar');
    this.mute.setAttribute('aria-pressed', String(p.muted));
    this.vol.value = String(p.muted ? 0 : Math.round(p.volume * 100));
  }
  /**
   * Encoder stage (JPEG / pixel sort): skipped while media plays; in the still animation it
   * runs at its own pace (the last encoded frame is held). Says which.
   */
  private syncNote(p: Timeline, l: Layer, still: boolean): void {
    this.note.hidden = !(p.playing && l.fx && encParams(l.fx) !== null);
    this.note.textContent = still ? 'JPEG/SORT: A SU RITMO' : 'JPEG/SORT: SOLO EN PAUSA';
    this.note.title = still
      ? 'JPEG y pixel sort tardan más que un fotograma: se muestra el último fotograma codificado hasta que llega el siguiente. La exportación los aplica a todos.'
      : 'JPEG y pixel sort son demasiado lentos para cada fotograma: se aplican al pausar, al capturar y al exportar';
  }
}
