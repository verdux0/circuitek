/**
 * Runs `fn` over the items, up to `limit` at a time, and yields the results in the order of the
 * items. While the caller works on one result the next ones go on, but never more than `limit`
 * are started and not yet handed over. An error comes out in its turn, after the results before it.
 */
export async function* inOrder<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): AsyncGenerator<R, void, void> {
  const started: Promise<R>[] = [];
  let next = 0;
  const fill = (): void => {
    while (started.length < limit && next < items.length) {
      const p = fn(items[next++]);
      p.catch(() => {}); // reported when its turn comes
      started.push(p);
    }
  };
  for (fill(); started.length; fill()) yield await started.shift()!;
}
