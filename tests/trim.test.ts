import { describe, expect, it } from 'vitest';
import { MIN_TRIM, moveTrim } from '../src/media/trim';

describe('moveTrim (recortar vídeo)', () => {
  const r = { start: 2, end: 6 };
  it('moves one end and leaves the other', () => {
    expect(moveTrim(r, 'start', 3, 10)).toEqual({ start: 3, end: 6 });
    expect(moveTrim(r, 'end', 8, 10)).toEqual({ start: 2, end: 8 });
  });
  it('stays inside the video', () => {
    expect(moveTrim(r, 'start', -5, 10).start).toBe(0);
    expect(moveTrim(r, 'end', 99, 10).end).toBe(10);
  });
  it('the ends never cross', () => {
    expect(moveTrim(r, 'start', 9, 10).start).toBeCloseTo(6 - MIN_TRIM);
    expect(moveTrim(r, 'end', 0, 10).end).toBeCloseTo(2 + MIN_TRIM);
  });
  it('an empty field (NaN) changes nothing, and a tiny video keeps its whole range', () => {
    expect(moveTrim(r, 'start', NaN, 10)).toEqual(r);
    expect(moveTrim({ start: 0, end: 0.05 }, 'start', 0.04, 0.05)).toEqual({ start: 0, end: 0.05 });
  });
});
