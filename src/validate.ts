/** Building blocks of the sanitize* functions: unknown JSON in, a value that is safe to use out. */
import { clamp } from './math';

/** A finite number clamped to lo..hi; anything else → `def`. */
export const numberIn = (v: unknown, lo: number, hi: number, def: number): number => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : def);

/** One of the allowed strings; anything else → `def`. */
export const oneOf = <T extends string>(v: unknown, opts: readonly T[], def: T): T => (opts.includes(v as T) ? (v as T) : def);

/** The value as a record; not an object → an empty one. */
export const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {});
