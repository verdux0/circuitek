import { describe, expect, it } from 'vitest';
import { GifWriter } from 'omggif';
import fixtureJson from './fixtures/gifcities-computer.json';
import {
  LIMIT_FIRST, LIMIT_MAX, MAX_GIF_BYTES, SearchCache, SearchError, buildSearchUrl, mayHaveMore, nextLimit, queryKey, checkGif, downloadGif, gifUrl, isAllowedGifUrl, isHost, parseResults,
  resultFileName, safePageUrl, search, searchWorker,
} from '../src/gifsearch/client';
import { stepText } from '../src/gifsearch/steps';

// Real API response (trimmed), saved on 18-11-2026: tests never touch the network.
const fixture: unknown[] = fixtureJson;

const makeGif = (frames: number, w = 8, h = 6): Uint8Array => {
  const buf = new Uint8Array(8192);
  const g = new GifWriter(buf as unknown as number[], w, h, { palette: [0, 0xffffff], loop: 0 });
  for (let i = 0; i < frames; i++) g.addFrame(0, 0, w, h, Array.from({ length: w * h }, (_, k) => (k + i) % 2), { delay: 5 });
  return buf.slice(0, g.end());
};

/** A fake fetch returning `body` with headers; records the URL and init it was called with. */
function fakeFetch(body: BodyInit | (() => Promise<never>), init: ResponseInit = {}) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const f = (async (url: string, i?: RequestInit) => {
    calls.push({ url, init: i });
    if (typeof body === 'function') return body();
    return new Response(body, init);
  }) as unknown as typeof fetch;
  return { f, calls };
}

describe('search URL', () => {
  it('builds the JSON API URL with q and limit, encoded', () => {
    expect(buildSearchUrl('computer')).toBe('https://gifcities.archive.org/api/v1/gifsearch?q=computer&limit=300');
    expect(buildSearchUrl('  under   construction ', 50)).toBe('https://gifcities.archive.org/api/v1/gifsearch?q=under+construction&limit=50');
    expect(buildSearchUrl('a&b=c#d')).toContain('q=a%26b%3Dc%23d');
  });
  it('empty → null; long queries capped; limit clamped', () => {
    expect(buildSearchUrl('   ')).toBeNull();
    expect(new URL(buildSearchUrl('x'.repeat(500))!).searchParams.get('q')!.length).toBe(100);
    expect(new URL(buildSearchUrl('x', 99999)!).searchParams.get('limit')).toBe(String(LIMIT_MAX));
    expect(new URL(buildSearchUrl('x', -3)!).searchParams.get('limit')).toBe('1');
  });
});

describe('parser (real fixture)', () => {
  const r = parseResults(fixture);
  it('keeps real images, drops checksum "-"', () => {
    expect(fixture.length).toBe(11);
    expect(r.length).toBe(10);
    expect(r.every((x) => x.checksum !== '-')).toBe(true);
  });
  it('maps checksum → blob URL, Wayback page, size and title', () => {
    expect(r[0]).toEqual({
      checksum: '3VOFVM3PZ2T7GHF52NCCCVJATK3C7ILZ',
      gif: 'https://blob.gifcities.org/gifcities/3VOFVM3PZ2T7GHF52NCCCVJATK3C7ILZ.gif',
      page: 'https://web.archive.org/web/20091026213653/http://www.geocities.com/mazuki2873/computer/index.htm',
      width: 280, height: 100, title: 'mazuki2873 images m azuki new animation',
    });
  });
  it('garbage never throws and yields nothing', () => {
    for (const bad of [null, 1, 'x', {}, [null, 3, 'a', { checksum: 'nope' }]]) expect(parseResults(bad)).toEqual([]);
  });
  it('rejects odd checksums, untrusted pages, dedupes and sanitizes text', () => {
    const ok = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
    const out = parseResults([
      { checksum: ok, page: 'javascript:alert(1)', url_text: '<img src=x onerror=alert(1)>', width: -5, height: 'x' },
      { checksum: ok },
      { checksum: '../../etc/passwd' },
      { checksum: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
    ]);
    expect(out.length).toBe(1);
    expect(out[0].page).toBeNull();
    expect(out[0].width).toBe(0);
    // Title is kept as plain text: the UI puts it in textContent, never innerHTML.
    expect(out[0].title).toBe('<img src=x onerror=alert(1)>');
  });
  it('file names from the title words', () => {
    expect(resultFileName(r[0])).toBe('mazuki2873-images-m-azuki-new-animation.gif');
    expect(resultFileName({ ...r[0], title: '' })).toBe('3vofvm3pz2t7.gif');
  });
});

describe('domain validation', () => {
  it('https and exact host only', () => {
    expect(isHost('https://blob.gifcities.org/x', 'blob.gifcities.org')).toBe(true);
    expect(isHost('http://blob.gifcities.org/x', 'blob.gifcities.org')).toBe(false);
    expect(isHost('https://blob.gifcities.org.evil.com/x', 'blob.gifcities.org')).toBe(false);
    expect(isHost('https://user@blob.gifcities.org/x', 'blob.gifcities.org')).toBe(false);
    expect(isHost('https://blob.gifcities.org:8443/x', 'blob.gifcities.org')).toBe(false);
    expect(isHost('not a url', 'blob.gifcities.org')).toBe(false);
  });
  it('GIF URLs: blob store path with a base32 checksum', () => {
    expect(isAllowedGifUrl(gifUrl('3VOFVM3PZ2T7GHF52NCCCVJATK3C7ILZ')!)).toBe(true);
    expect(isAllowedGifUrl('https://blob.gifcities.org/gifcities/../secret.gif')).toBe(false);
    expect(isAllowedGifUrl('https://blob.gifcities.org/other/3VOFVM3PZ2T7GHF52NCCCVJATK3C7ILZ.gif')).toBe(false);
    expect(isAllowedGifUrl('https://example.com/a.gif')).toBe(false);
    expect(gifUrl('-')).toBeNull();
  });
  it('page links: Wayback Machine only', () => {
    expect(safePageUrl('https://web.archive.org/web/1/http://geocities.com/')).not.toBeNull();
    expect(safePageUrl('https://web.archive.org/save/x')).toBeNull();
    expect(safePageUrl('http://web.archive.org/web/1/x')).toBeNull();
    expect(safePageUrl('https://evil.com/web/1')).toBeNull();
  });
});

describe('search() with a mocked network', () => {
  it('parses a good response and sends no credentials nor referrer', async () => {
    const { f, calls } = fakeFetch(JSON.stringify(fixture), { status: 200, headers: { 'content-type': 'application/json' } });
    const r = await search('computer', 300, undefined, f);
    expect(r.length).toBe(10);
    expect(calls[0].init?.credentials).toBe('omit');
    expect(calls[0].init?.referrerPolicy).toBe('no-referrer');
  });
  it('maps failures to clear error kinds', async () => {
    await expect(search('x', 10, undefined, fakeFetch('oops', { status: 503 }).f)).rejects.toMatchObject({ kind: 'http' });
    await expect(search('x', 10, undefined, fakeFetch('<html>', { status: 200 }).f)).rejects.toMatchObject({ kind: 'format' });
    await expect(search('x', 10, undefined, fakeFetch(() => Promise.reject(new TypeError('Failed to fetch'))).f)).rejects.toMatchObject({ kind: 'network' });
  });
  it('empty query: no request at all', async () => {
    const { f, calls } = fakeFetch('[]');
    expect(await search('   ', 10, undefined, f)).toEqual([]);
    expect(calls.length).toBe(0);
  });
});

describe('searchWorker() with a mocked network', () => {
  const W = 'https://gifs.example.workers.dev';
  const page = (over: object = {}) => JSON.stringify({ results: fixture, page: 1, hasMore: true, ...over });
  it('asks for the page and keeps the order of the answer', async () => {
    const { f, calls } = fakeFetch(page());
    const r = await searchWorker(W, '  under   construction ', 2, undefined, f);
    expect(calls[0].url).toBe(`${W}/search?q=under+construction&page=2`);
    expect(calls[0].init?.credentials).toBe('omit');
    expect(r.hasMore).toBe(true);
    expect(r.results).toEqual(parseResults(fixture));
  });
  it('an address with a path or a final slash works too', async () => {
    const { f, calls } = fakeFetch(page());
    await searchWorker(`${W}/`, 'x', 1, undefined, f);
    await searchWorker(`${W}/gifs`, 'x', 1, undefined, f);
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual(['/search', '/gifs/search']);
  });
  it('every failure rejects with a SearchError (the caller then uses the old API)', async () => {
    for (const [body, init, kind] of [
      ['{"reason":"rate_limited"}', { status: 503 }, 'http'],
      ['{"reason":"parse_error"}', { status: 502 }, 'http'],
      ['<html>', {}, 'format'],
      ['null', {}, 'format'],
      ['{"results":"x"}', {}, 'format'],
      [() => Promise.reject(new TypeError('Failed to fetch')), {}, 'network'],
    ] as const) {
      const e: unknown = await searchWorker(W, 'x', 1, undefined, fakeFetch(body, init).f).catch((x: unknown) => x);
      expect(e).toBeInstanceOf(SearchError);
      expect(e).toMatchObject({ kind });
    }
  });
  const never = (async (_u: string, i?: RequestInit) => new Promise((_, rej) => i?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))) as unknown as typeof fetch;
  it('a slow Worker times out; an abort of the caller is an AbortError', async () => {
    await expect(searchWorker(W, 'x', 1, undefined, never, 20)).rejects.toMatchObject({ kind: 'timeout' });
    const ac = new AbortController();
    const p = searchWorker(W, 'x', 1, ac.signal, never);
    ac.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
  it('a wrong address rejects too', async () => {
    await expect(searchWorker('nope', 'x', 1, undefined, fakeFetch(page()).f)).rejects.toBeInstanceOf(Error);
  });
});

describe('stepText (what the search is doing)', () => {
  it('starts with who is asked, without seconds', () => {
    expect(stepText('worker', 0)).toBe('Preguntando a gifcities.org…');
    expect(stepText('api', 0.9)).toBe('Preguntando al Internet Archive…');
    expect(stepText('fallback', -1)).toBe('Cambiando al buscador original del Internet Archive…');
  });
  it('moves on as time passes, counting whole seconds', () => {
    expect(stepText('worker', 1.9)).toMatch(/por significado · 1 s$/);
    expect(stepText('worker', 3)).toMatch(/6 s, pruebo con el buscador original · 3 s$/);
    expect(stepText('api', 2)).toMatch(/4 millones de GIF · 2 s$/);
    expect(stepText('fallback', 5)).toMatch(/unos 7 s · 5 s$/);
    expect(stepText('api', 12.7)).toMatch(/hasta 20 s · 12 s$/);
  });
});

describe('GIF limits', () => {
  it('checkGif: signature, size, frames', () => {
    expect(checkGif(makeGif(3))).toBeNull();
    expect(checkGif(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe('no es un GIF');
    expect(checkGif(makeGif(5), 4)).toContain('demasiados fotogramas');
    expect(checkGif(makeGif(1, 300, 10), 600, 256)).toContain('demasiado grande');
  });
  const url = gifUrl('3VOFVM3PZ2T7GHF52NCCCVJATK3C7ILZ')!;
  it('downloadGif: returns validated bytes and reports progress', async () => {
    const gif = makeGif(2);
    const seen: number[] = [];
    const { f } = fakeFetch(gif as BodyInit, { status: 200, headers: { 'content-type': 'image/gif' } });
    const b = await downloadGif(url, undefined, (g) => seen.push(g), f);
    expect([...b]).toEqual([...gif]);
    expect(seen.at(-1)).toBe(gif.length);
  });
  it('downloadGif: refuses foreign URLs, wrong types, declared and actual oversize', async () => {
    await expect(downloadGif('https://example.com/a.gif')).rejects.toBeInstanceOf(SearchError);
    await expect(downloadGif(url, undefined, undefined, fakeFetch('x', { headers: { 'content-type': 'text/html' } }).f)).rejects.toMatchObject({ kind: 'format' });
    await expect(downloadGif(url, undefined, undefined, fakeFetch('x', { headers: { 'content-type': 'image/gif', 'content-length': String(MAX_GIF_BYTES + 1) } }).f)).rejects.toMatchObject({ kind: 'limit' });
    // No content-length: the stream is cut as soon as it passes the cap.
    const big = new ReadableStream<Uint8Array>({
      pull(c) {
        c.enqueue(new Uint8Array(1024 * 1024));
      },
    });
    await expect(downloadGif(url, undefined, undefined, fakeFetch(big, { headers: { 'content-type': 'image/gif' } }).f)).rejects.toMatchObject({ kind: 'limit' });
  });
  it('downloadGif: caller abort propagates (cancel button)', async () => {
    const ac = new AbortController();
    const slow = (async (_u: string, i?: RequestInit) => new Promise((_, rej) => i?.signal?.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError'))))) as unknown as typeof fetch;
    const p = downloadGif(url, ac.signal, undefined, slow);
    ac.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('paging and cache', () => {
  it('first request, then x4 up to the maximum', () => {
    expect(LIMIT_FIRST).toBe(300);
    expect(nextLimit(LIMIT_FIRST)).toBe(LIMIT_MAX);
    expect(nextLimit(100)).toBe(400);
    expect(nextLimit(LIMIT_MAX)).toBe(LIMIT_MAX);
    expect(nextLimit(0)).toBe(LIMIT_FIRST);
  });
  it('more results only when the API filled the whole limit', () => {
    expect(mayHaveMore({ limit: 60, lastBatch: 60 })).toBe(true);
    expect(mayHaveMore({ limit: 60, lastBatch: 42 })).toBe(false);
    expect(mayHaveMore({ limit: LIMIT_MAX, lastBatch: LIMIT_MAX })).toBe(false);
  });
  it('query keys ignore case and extra spaces', () => {
    expect(queryKey('  Under   Construction ')).toBe('under construction');
  });
  it('cache returns entries by normalised query and evicts the least recently used', () => {
    const c = new SearchCache(2);
    const e = (n: number) => ({ results: [], limit: n, lastBatch: 0 });
    c.set('a', e(1));
    c.set('b', e(2));
    expect(c.get(' A ')?.limit).toBe(1); // refreshes "a"
    c.set('c', e(3)); // evicts "b"
    expect(c.get('b')).toBeUndefined();
    expect(c.get('a')?.limit).toBe(1);
    expect(c.get('c')?.limit).toBe(3);
    expect(c.size).toBe(2);
    c.set('   ', e(9));
    expect(c.size).toBe(2);
  });
});

describe('search body read', () => {
  it('a response cut while reading is a network SearchError', async () => {
    const body = new ReadableStream<Uint8Array>({ start(c) { c.error(new TypeError('network reset')); } });
    const f = (async () => new Response(body, { status: 200 })) as unknown as typeof fetch;
    const err = await search('computer', 60, undefined, f).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(SearchError);
    expect((err as SearchError).kind).toBe('network');
  });
});
