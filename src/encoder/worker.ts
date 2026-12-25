/// <reference lib="webworker" />
import { processEnc } from './process';
import type { EncParams } from '../model';

export interface EncRequest {
  w: number;
  h: number;
  buf: ArrayBuffer;
  p: EncParams;
  seed: number;
}
export type EncResponse = { pong: true } | { w: number; h: number; buf: ArrayBuffer } | { error: string };

const ctx = self as unknown as DedicatedWorkerGlobalScope;

/** One image at a time: the client waits for the answer before it sends another. */
ctx.onmessage = async (e: MessageEvent<EncRequest | { ping: true }>) => {
  if ('ping' in e.data) {
    ctx.postMessage({ pong: true } satisfies EncResponse);
    return;
  }
  const { w, h, buf, p, seed } = e.data;
  try {
    const img = await processEnc(new ImageData(new Uint8ClampedArray(buf), w, h), p, seed);
    const out = img.data.buffer as ArrayBuffer;
    ctx.postMessage({ w, h, buf: out } satisfies EncResponse, [out]);
  } catch (err) {
    ctx.postMessage({ error: (err as Error).message } satisfies EncResponse);
  }
};
