/**
 * Writes a GIF with several workers: dithering is the slow part and every frame is dithered on
 * its own, so a few workers share it; one more writes the frames in order.
 */
import GifWorker from './gif.worker?worker&inline';
import type { GifFormat, GifReply, GifRequest, GifResponses } from './gif.worker';

/** Workers that dither, at most (created as they are needed). */
const MAX_DITHERERS = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
/** Frames dithered or waiting to be written, at most: bounds the memory. */
const MAX_IN_FLIGHT = MAX_DITHERERS + 2;

/** A worker that answers its requests in the order they were sent. */
class Channel {
  private readonly worker = new GifWorker() as Worker;
  private readonly waiting: { resolve: (r: never) => void; reject: (err: unknown) => void }[] = [];

  /** `onFail`: the worker is broken or a request failed. */
  constructor(onFail: (err: Error) => void) {
    this.worker.onmessage = (e: MessageEvent<GifReply>) => {
      if ('error' in e.data) onFail(new Error(`GIF: ${e.data.error}`));
      else this.waiting.shift()?.resolve(e.data as never);
    };
    this.worker.onerror = (e) => onFail(new Error(`GIF: ${e.message || 'el worker falló'}`));
  }
  /** Requests not answered yet. */
  get load(): number {
    return this.waiting.length;
  }
  post(m: GifRequest): void {
    this.worker.postMessage(m);
  }
  request<T extends keyof GifResponses>(m: Extract<GifRequest, { type: T }>, transfer: Transferable[]): Promise<GifResponses[T]> {
    return new Promise((resolve, reject) => {
      this.waiting.push({ resolve, reject });
      this.worker.postMessage(m, transfer);
    });
  }
  close(err: unknown): void {
    this.worker.terminate();
    for (const w of this.waiting.splice(0)) w.reject(err);
  }
}

export class GifWriter {
  private readonly file = this.channel();
  private readonly ditherers: Channel[] = [];
  private format: GifFormat | null = null;
  /** Frames on their way to the file, oldest first. */
  private readonly inFlight: Promise<void>[] = [];
  /** Settles when every frame added so far has been written. */
  private written: Promise<void> = Promise.resolve();
  private failure: { err: unknown } | null = null;

  /** `write` receives the bytes of the file, in order. */
  constructor(private readonly write: (bytes: Uint8Array) => Promise<void>, signal: AbortSignal) {
    signal.addEventListener('abort', () => this.fail(signal.reason), { once: true });
  }
  private channel(): Channel {
    return new Channel((err) => this.fail(err));
  }
  /** Stops every worker; everything that waits for them ends with `err`. */
  private fail(err: unknown): void {
    this.failure ??= { err };
    for (const c of [this.file, ...this.ditherers]) c.close(this.failure.err);
  }
  private check(): void {
    if (this.failure) throw this.failure.err;
  }

  /** A palette for the whole file from sampled RGBA pixels. */
  async palette(samples: Uint8Array<ArrayBuffer>, colors: number, transparent: boolean): Promise<GifFormat['palette']> {
    this.check();
    return (await this.file.request<'palette'>({ type: 'palette', samples: samples.buffer, colors, transparent }, [samples.buffer])).palette;
  }
  start(format: GifFormat): void {
    this.format = format;
    this.file.post({ type: 'start', format });
  }

  /**
   * Adds the next frame (its pixels are taken over); `done` is called once it is in the file.
   * Resolves when there is room for one more.
   */
  async add(img: ImageData, delayCs: number, done: () => void): Promise<void> {
    this.check();
    const rgba = img.data.buffer as ArrayBuffer;
    const dithered = this.freeDitherer().request<'dither'>({ type: 'dither', rgba, format: this.format! }, [rgba]);
    dithered.catch(() => {}); // seen below, when its turn comes
    const before = this.written;
    this.written = (async () => {
      await before;
      const { index } = await dithered;
      const { bytes } = await this.file.request<'frame'>({ type: 'frame', index, delayCs }, [index]);
      await this.write(new Uint8Array(bytes));
      done();
    })();
    this.written.catch(() => {}); // seen when waiting for room, or in finish()
    this.inFlight.push(this.written);
    if (this.inFlight.length >= MAX_IN_FLIGHT) await this.inFlight.shift();
  }
  private freeDitherer(): Channel {
    const idle = this.ditherers.find((c) => c.load === 0);
    if (idle) return idle;
    if (this.ditherers.length < MAX_DITHERERS) {
      const c = this.channel();
      this.ditherers.push(c);
      return c;
    }
    return this.ditherers.reduce((a, b) => (b.load < a.load ? b : a));
  }

  /** Waits for every frame and writes the end of the file. */
  async finish(): Promise<void> {
    await this.written;
    this.check();
    const { bytes } = await this.file.request<'finish'>({ type: 'finish' }, []);
    await this.write(new Uint8Array(bytes));
  }
  /** Stops the workers (finished, failed or cancelled) and waits for a write in progress. */
  async dispose(): Promise<void> {
    this.fail(new Error('GIF: cerrado'));
    await this.written.catch(() => {});
  }
}
