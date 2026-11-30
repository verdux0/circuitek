/**
 * Cutting a video to a time range («Recortar vídeo…»). Built on Mediabunny's Conversion API as
 * in its guide (https://mediabunny.dev/guide/converting-media-files#trimming): packets are copied
 * untouched when the cut allows it, and only re-encoded when it starts between key frames.
 */
import type { ConversionCopyOptions, Input } from 'mediabunny';

export interface TrimRange {
  start: number;
  end: number;
}

/** Shortest clip (s). */
export const MIN_TRIM = 0.1;
const EPS = 1e-3;
/**
 * Copy only when the cut is exact: an expanded cut would hide extra frames behind an edit list,
 * which <video> honours and the frame-by-frame export does not.
 */
const COPY: ConversionCopyOptions = { boundaryTolerance: EPS };

/**
 * Moves one end of the range to t; it never crosses the other end nor leaves the video.
 * Adapted from Vtrim (https://github.com/MhdBssd/Vtrim, MIT): instead of ignoring a move past
 * the other handle it stops next to it.
 */
export function moveTrim(r: TrimRange, which: keyof TrimRange, t: number, duration: number, min = MIN_TRIM): TrimRange {
  if (!Number.isFinite(t)) return r;
  const gap = Math.min(min, duration);
  return which === 'start'
    ? { start: Math.max(0, Math.min(t, r.end - gap)), end: r.end }
    : { start: r.start, end: Math.min(duration, Math.max(t, r.start + gap)) };
}

async function openInput(blob: Blob): Promise<{ mb: typeof import('mediabunny'); input: Input }> {
  const mb = await import('mediabunny');
  return { mb, input: new mb.Input({ source: new mb.BlobSource(blob), formats: mb.ALL_FORMATS }) };
}

/** Draws n thumbnails spread over the video into the canvas (one pass, in decode order). */
export async function drawStrip(blob: Blob, duration: number, canvas: HTMLCanvasElement, n: number, signal: AbortSignal): Promise<void> {
  const { mb, input } = await openInput(blob);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track || !(await track.canDecode()) || signal.aborted) return;
    const first = await track.getFirstTimestamp();
    const g = canvas.getContext('2d')!;
    const w = canvas.width / n;
    const sink = new mb.CanvasSink(track, { width: Math.round(w), height: canvas.height, fit: 'cover', poolSize: 1 });
    let i = 0;
    for await (const c of sink.canvasesAtTimestamps(Array.from({ length: n }, (_, k) => first + ((k + 0.5) * duration) / n))) {
      if (signal.aborted) return;
      if (c) g.drawImage(c.canvas, i * w, 0, w, canvas.height);
      i++;
    }
  } finally {
    input.dispose();
  }
}

export interface TrimResult {
  blob: Blob;
  /** The original had sound that could not be kept. */
  audioLost: boolean;
}

/** The part of the video between start and end (s, as the player counts them), as a new file. */
export async function trimVideo(blob: Blob, r: TrimRange, duration: number, onProgress: (f: number) => void, signal: AbortSignal): Promise<TrimResult> {
  const { mb, input } = await openInput(blob);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('no se encuentra la pista de vídeo');
    const first = await track.getFirstTimestamp();
    const trim: { start?: number; end?: number } = {};
    if (r.start > EPS) trim.start = first + r.start;
    if (r.end < duration - EPS) trim.end = first + r.end;
    // Same family as the original (so packets can be copied); the other one if that cannot be written.
    const webm = (await input.getFormat()) === mb.WEBM;
    for (const asWebm of [webm, !webm]) {
      signal.throwIfAborted();
      const target = new mb.BufferTarget();
      const output = new mb.Output({ format: asWebm ? new mb.WebMOutputFormat() : new mb.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
      const conv = await mb.Conversion.init({
        input, output, trim, tracks: 'primary', copy: COPY, showWarnings: false,
        video: asWebm ? { alpha: 'keep' } : {},
      });
      if (!conv.isValid || !conv.utilizedTracks.some((t) => t.isVideoTrack())) {
        await conv.cancel();
        continue;
      }
      conv.onProgress = onProgress;
      const stop = (): void => void conv.cancel();
      signal.addEventListener('abort', stop, { once: true });
      try {
        signal.throwIfAborted();
        await conv.execute();
      } finally {
        signal.removeEventListener('abort', stop);
      }
      signal.throwIfAborted();
      const audio = await input.getPrimaryAudioTrack();
      return {
        blob: new Blob([target.buffer!], { type: asWebm ? 'video/webm' : 'video/mp4' }),
        audioLost: !!audio && !conv.utilizedTracks.some((t) => t.isAudioTrack()),
      };
    }
    throw new Error('este navegador no puede recodificarlo');
  } finally {
    input.dispose();
  }
}
