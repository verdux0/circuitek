/**
 * `window.__circuitek`: what the browser tests use to read the app's state, compare pixels and
 * drive what has no button. The app itself never uses it.
 */
import { cloneDoc, sanitizeDoc, type DocState } from '../doc';
import { FrameSource } from '../export/exporter';
import { sanitizeSettings } from '../export/settings';
import { GifPlayer } from '../media/player';
import { cloneState, parsePresetFile, sanitizeState, toPresetFile } from '../model';
import { makeSampleImage } from '../sample';
import type { TextProps } from '../text';
import type { App } from './app';

async function hashPixels(img: ImageData): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', img.data);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}
function toBase64(bytes: Uint8Array | Uint8ClampedArray): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function testApi(app: App) {
  const { store, assets, playback, preview, projects, lookClip } = app;
  const { anim } = playback;
  const { engine } = preview;
  const { viewport } = app.view;
  return {
    /** Dock layout (tests): read it, show / hide panels by id. */
    dock: {
      layout: () => app.shell.dock.layout,
      toggle: (id: string, visible?: boolean) => app.shell.toggle(id, visible),
      focus: (id: string) => app.shell.focus(id),
    },
    /** Still animation clock (tests): drive it and read its stats. */
    anim: {
      play: () => anim.play(),
      stop: () => anim.stop(),
      show: (i: number) => anim.show(i),
      state: () => ({ current: anim.current, playing: anim.playing, painted: anim.painted, dropped: anim.dropped, fps: anim.fps, loopFrames: anim.loopFrames, enc: { ...engine.gl.encStats }, fx: { ...engine.gl.fxStats } }),
    },
    historySize: () => store.historySize,
    /** Hash of the editor's screen canvas: exactly what the user sees. */
    screenHash: () => hashPixels(preview.ctx.getImageData(0, 0, preview.canvas.width, preview.canvas.height)),
    /** Export frame i of the generated animation, at the preview size, through the exporter's own FrameSource. */
    exportFrameHash: async (i: number) => {
      const src = new FrameSource(
        { engine, provider: preview.provider, players: playback.players, blobFor: assets.file },
        cloneDoc(store.doc), engine.previewW, engine.previewH,
      );
      src.loop = anim.loopFrames;
      try {
        await src.init();
        return await hashPixels(await src.renderAt(0, i));
      } finally {
        src.dispose();
      }
    },
    /** Export: defaults, a folder to write to (tests pass an OPFS directory instead of the native picker). */
    exportDefaults: () => app.exportUi.defaults,
    setExportDefaults: (s: unknown) => app.exportUi.saveDefaults(sanitizeSettings(s)),
    setExportFolder: (h: FileSystemDirectoryHandle | null) => app.exportUi.setFolder(h),
    /** Parses an exported video (base64) with Mediabunny: container, codecs, size, duration, frame rate. */
    inspectVideo: async (b64: string) => {
      const mb = await import('mediabunny');
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const input = new mb.Input({ source: new mb.BufferSource(bytes), formats: mb.ALL_FORMATS });
      try {
        const v = await input.getPrimaryVideoTrack();
        const a = await input.getPrimaryAudioTrack();
        const stats = v ? await v.computePacketStats() : null;
        return {
          format: (await input.getFormat()).name, codec: v?.codec ?? null, w: v?.displayWidth ?? 0, h: v?.displayHeight ?? 0,
          duration: await input.computeDuration(), fps: stats?.averagePacketRate ?? 0, frames: stats?.packetCount ?? 0, audio: a?.codec ?? null,
          alpha: v ? await v.canBeTransparent() : false,
        };
      } finally {
        input.dispose();
      }
    },
    /** Transport state of the media bar (null without layers); `fx` = the effects clock. */
    media: () => {
      const t = playback.target();
      if (!t) return null;
      const p = t.player;
      const pl = playback.ordered()[0];
      return {
        kind: p.kind, decoder: pl instanceof GifPlayer ? pl.decoder : pl ? 'video' : 'anim', w: p.w, h: p.h, duration: p.duration, time: p.time,
        frame: p.frame, fps: p.fps, stamp: p.stamp, playing: p.playing, speed: p.speed, loop: p.loop, volume: p.volume,
        muted: p.muted, hasAudio: p.hasAudio, fx: { current: anim.current, playing: anim.playing, loopFrames: anim.loopFrames },
        players: playback.ordered().map((x) => ({ kind: x.kind, playing: x.playing, frame: x.frame })),
      };
    },
    /** Preview renders since load (fps = delta / seconds). */
    presents: () => preview.presents,
    /** Renders one "new frame" now (texture re-upload + every pass) and waits for the GPU: per-frame cost. */
    renderOnce: () => {
      const pl = playback.ordered()[0];
      if (pl) (pl as { stamp: number }).stamp++;
      engine.renderPreview(store.doc, preview.ctx, false);
      const gl = engine.gl.gl;
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    },
    players: () => playback.players.size,
    /** Size of the still the newest project holds for its first layer (capture = full resolution). */
    newestProjectStill: async () => {
      const all = await projects.store.list();
      const newest = all.sort((a, b) => b.updated - a.updated)[0];
      const rec = newest ? await projects.store.get(newest.id) : null;
      const l = rec?.doc.layers.find((x) => !x.text);
      const bm = l ? (assets.bitmaps.get(l.src)?.full as ImageBitmap | undefined) : undefined;
      return l ? { w: bm?.width ?? 0, h: bm?.height ?? 0, media: !!l.media, layerW: l.w, layerH: l.h } : null;
    },
    loadSample: async () => {
      await app.importer.addImage(await makeSampleImage(), 'Carta de ajuste', undefined, true);
    },
    addSampleLayer: async (w?: number, h?: number) => (await app.importer.addImage(await makeSampleImage(w, h), 'Muestra')).id,
    getDoc: () => cloneDoc(store.doc),
    addText: () => app.text.add(),
    /** Opens a stored document as the app would (sanitize + load fonts / bitmaps). */
    openDoc: async (o: unknown) => store.replace((await app.hydrator.hydrate(sanitizeDoc(o), () => undefined)).doc),
    fontPickerMs: () => app.text.picker.lastOpenMs,
    fontNote: () => {
      const t = store.active?.text;
      return t ? app.fonts.note(t, store.doc.active) : '';
    },
    editText: (id: string, patch: Partial<TextProps>) => app.text.edit(id, patch, 'once'),
    setDoc: (d: DocState) => store.editDoc((x) => Object.assign(x, cloneDoc(d)), 'once'),
    view: () => ({ zoom: viewport.zoom, x: viewport.stage.x(), y: viewport.stage.y(), preview: [engine.previewW, engine.previewH] }),
    getState: () => cloneState(store.fx),
    setState: (s: unknown) => store.applyFx(sanitizeState(s)),
    hash: async (s?: unknown) => hashPixels(await engine.renderPreviewPixels(s ? store.withFx(sanitizeState(s)) : store.doc)),
    /** Raw preview pixels as base64 (tests compare renders across browser sessions). */
    pixels: async () => toBase64((await engine.renderPreviewPixels(store.doc)).data),
    session: () => app.session,
    gpuMemory: () => engine.memory,
    /** Full-resolution PNG export (what Exportar PNG writes: crop and effects included), as base64. */
    exportPng: async (scale = 1) => {
      const r = await engine.exportFull(store.doc, 'image/png', () => {}, { scale });
      return toBase64(new Uint8Array(await r.blob.arrayBuffer()));
    },
    exportSize: async (type: 'image/png' | 'image/jpeg' = 'image/png') => {
      const r = await engine.exportFull(store.doc, type);
      return { w: r.w, h: r.h, bytes: r.blob.size, original: [store.doc.w, store.doc.h] };
    },
    presetRoundTrip: () => parsePresetFile(JSON.stringify(toPresetFile('t', store.fx))).state,
    saveProject: (asNew = false) => projects.save(asNew),
    openProject: (id: string) => projects.open(id),
    projects: () => projects.store.list(),
    currentProject: () => (projects.current ? { ...projects.current, dirty: projects.dirty } : null),
    styleClip: () => (lookClip.style ? { ...lookClip.style } : null),
    circuitClip: () => (lookClip.circuit ? { ...lookClip.circuit } : null),
    clearProjects: async () => {
      for (const p of await projects.store.list()) await projects.store.remove(p.id);
      projects.setCurrent(null);
      await projects.refresh();
    },
  };
}

export function installTestApi(app: App): void {
  Object.assign(window, { __circuitek: testApi(app) });
}
