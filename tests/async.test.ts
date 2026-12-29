import { describe, expect, it } from 'vitest';
import { inOrder } from '../src/async';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('inOrder', () => {
  it('keeps the order and never goes over the limit', async () => {
    let running = 0;
    let most = 0;
    const out: number[] = [];
    for await (const v of inOrder([30, 5, 15, 1, 10], 3, async (ms) => {
      most = Math.max(most, ++running);
      await wait(ms);
      running--;
      return ms;
    })) out.push(v);
    expect(out).toEqual([30, 5, 15, 1, 10]);
    expect(most).toBe(3);
  });
  it('with a limit of 1 it starts an item only when the previous result has been used', async () => {
    const log: string[] = [];
    for await (const v of inOrder(['a', 'b'], 1, async (x) => {
      log.push(`start ${x}`);
      return x;
    })) {
      await wait(2);
      log.push(`used ${v}`);
    }
    expect(log).toEqual(['start a', 'used a', 'start b', 'used b']);
  });
  it('throws an error in its turn', async () => {
    const out: number[] = [];
    const run = async () => {
      for await (const v of inOrder([1, 2, 3], 3, async (n) => {
        if (n === 2) throw new Error('two');
        return n;
      })) out.push(v);
    };
    await expect(run()).rejects.toThrow('two');
    expect(out).toEqual([1]);
  });
});
