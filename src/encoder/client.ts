import EncoderWorker from './worker?worker&inline';
import type { EncRequest, EncResponse } from './worker';
import { processEnc } from './process';
import type { EncParams } from '../model';

/** Layers encoded at the same time, at most. */
export const MAX_ENCODERS = Math.min(4, navigator.hardwareConcurrency || 1);
/** A worker that has not answered its first ping by then is taken as blocked. */
const START_TIMEOUT = 3000;

interface Job {
  img: ImageData;
  p: EncParams;
  seed: number;
  resolve: (r: ImageData) => void;
  reject: (err: Error) => void;
}
interface Slot {
  worker: Worker;
  job: Job | null;
}

const copyOf = (img: ImageData): ImageData => new ImageData(img.data.slice(), img.width, img.height);

/**
 * Runs the encoder stage in a small pool of Web Workers, one image per worker. A worker that
 * cannot start or breaks is dropped and its image goes to another; with none left (e.g. some
 * browsers block workers on file:// pages) the stage runs on the main thread, so the app never
 * hangs.
 */
export class EncoderClient {
  private readonly slots: Slot[] = [];
  private readonly queue: Job[] = [];
  /** Workers there may be: goes down when one fails. 0 = main thread. */
  private limit = MAX_ENCODERS;

  constructor() {
    // The first one starts with the app, so blocked workers are known before they are needed;
    // the others start when several images wait at once.
    this.addWorker();
  }

  /** Encodes a copy of `img`, which must not change until the result arrives. */
  run(img: ImageData, p: EncParams, seed: number): Promise<ImageData> {
    return new Promise((resolve, reject) => {
      this.queue.push({ img, p, seed, resolve, reject });
      this.pump();
    });
  }

  /** Hands the waiting images to free workers. */
  private pump(): void {
    while (this.queue.length) {
      const slot = this.slots.find((s) => !s.job) ?? this.addWorker();
      if (slot) this.send(slot, this.queue.shift()!);
      else if (this.limit > 0) return; // all busy: the next one to finish calls again
      else {
        const { img, p, seed, resolve, reject } = this.queue.shift()!;
        processEnc(copyOf(img), p, seed).then(resolve, reject);
      }
    }
  }
  private send(slot: Slot, job: Job): void {
    slot.job = job;
    const { data, width: w, height: h } = copyOf(job.img);
    const buf = data.buffer as ArrayBuffer;
    slot.worker.postMessage({ w, h, buf, p: job.p, seed: job.seed } satisfies EncRequest, [buf]);
  }

  private addWorker(): Slot | null {
    if (this.slots.length >= this.limit) return null;
    let worker: Worker;
    try {
      worker = new EncoderWorker();
    } catch {
      this.limit = this.slots.length;
      return null;
    }
    const slot: Slot = { worker, job: null };
    this.slots.push(slot);
    const timer = setTimeout(() => this.drop(slot), START_TIMEOUT);
    worker.onmessage = (e: MessageEvent<EncResponse>) => {
      clearTimeout(timer);
      if ('pong' in e.data) return;
      const { job } = slot;
      slot.job = null;
      if ('error' in e.data) job?.reject(new Error(e.data.error));
      else job?.resolve(new ImageData(new Uint8ClampedArray(e.data.buf), e.data.w, e.data.h));
      this.pump();
    };
    worker.onerror = () => {
      clearTimeout(timer);
      this.drop(slot);
    };
    worker.postMessage({ ping: true });
    return slot;
  }
  /** Gives up on a worker; what it was encoding goes first in the queue. */
  private drop(slot: Slot): void {
    const i = this.slots.indexOf(slot);
    if (i < 0) return;
    slot.worker.terminate();
    this.slots.splice(i, 1);
    this.limit = this.slots.length;
    if (slot.job) this.queue.unshift(slot.job);
    this.pump();
  }
}
