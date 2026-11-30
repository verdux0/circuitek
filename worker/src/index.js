/**
 * circuitek GIF search: reads gifcities.org/search (HTML without CORS) and returns JSON.
 *
 *   GET /search?q=…&page=1 → { results: [{ url_text, checksum, width, height, page, gif }], page, hasMore }
 *
 * The items have the fields of the old API (gifcities.archive.org/api/v1/gifsearch), so the app
 * reads both with the same parser. Errors are { reason } with a status of their own, never cached:
 *   400 bad_request · 403 forbidden_origin · 404 not_found · 405 method_not_allowed
 *   502 parse_error (there is a page, but it cannot be read) · 502 upstream_error · 502 network_error
 *   503 rate_limited · 504 timeout
 *
 * Nothing is logged and nothing but search results is stored.
 */

const UPSTREAM = 'https://gifcities.org/search';
/** gifcities.org ignores `page`: it pages with offset / page_size (400 is its maximum). */
const PAGE_SIZE = 200;
/** gifcities.org has nothing past 10,000 results. */
const MAX_PAGE = 50;
const MAX_QUERY = 100;
const CACHE_TTL = 7 * 24 * 3600;
/** How long gifcities.org is left alone after it says the limit was reached. */
const COOLDOWN = 600;
/** Longer than the app waits: a slow answer still reaches the cache for the next search. */
const UPSTREAM_TIMEOUT = 15000;
/** Change it when the shape of the stored answers changes: the old ones are then ignored. */
const KEY = 'v1';
const COOLDOWN_KEY = `${KEY}/cooldown`;

/** This isolate's own copy of the pause (works even without any storage). */
let cooldownUntil = 0;

class ApiError extends Error {
  constructor(status, reason) {
    super(reason);
    this.status = status;
    this.reason = reason;
  }
}

/** One spelling per search: "  Under   CONSTRUCTION " and "under construction" are the same. */
const normalize = (q) => q.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, MAX_QUERY).trim();

/* ------------------------------------ storage ------------------------------------ */

/*
 * Two layers: the Cache API (free and fast, but per data center, and with no effect on
 * *.workers.dev) and Workers KV when bound as GIF_CACHE (global, works everywhere). Storage
 * failures, such as KV's daily write limit, never break a search.
 */
const cacheUrl = (key) => `https://circuitek-gif-cache.internal/${key}`;

async function load(env, key) {
  try {
    const hit = await caches.default.match(cacheUrl(key));
    if (hit) return await hit.text();
  } catch {
    /* no cache here */
  }
  try {
    return (await env.GIF_CACHE?.get(key)) ?? null;
  } catch {
    return null;
  }
}

async function store(env, key, text, ttl) {
  await Promise.allSettled([
    (async () => caches.default.put(cacheUrl(key), new Response(text, { headers: { 'Cache-Control': `public, max-age=${ttl}` } })))(),
    (async () => env.GIF_CACHE?.put(key, text, { expirationTtl: ttl }))(),
  ]);
}

async function coolingDown(env) {
  if (Date.now() < cooldownUntil) return true;
  const until = Number(await load(env, COOLDOWN_KEY));
  if (!(until > Date.now())) return false;
  cooldownUntil = until;
  return true;
}

async function startCooldown(env) {
  cooldownUntil = Date.now() + COOLDOWN * 1000;
  await store(env, COOLDOWN_KEY, String(cooldownUntil), COOLDOWN);
}

/* ------------------------------------ reading gifcities.org ------------------------------------ */

const decode = (s) => s.replace(/&#0*39;|&#x27;/gi, "'").replace(/&quot;|&#34;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** Words from the address of the GeoCities page (the HTML gives no title). */
function titleOf(page) {
  const path = page.replace(/^https:\/\/web\.archive\.org\/web\/[^/]*\//, '').replace(/^https?:\/\/[^/]*/, '');
  let text = path;
  try {
    text = decodeURIComponent(path);
  } catch {
    /* odd escapes: as it is */
  }
  return text.replace(/\.(html?|gif|php|asp)$/i, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 120);
}

/**
 * What the page says. It relies on where links point rather than on CSS classes: a result is an
 * image of blob.gifcities.org inside a link to the Wayback Machine (decorations have no link).
 */
async function readPage(res) {
  const results = [];
  let title = '';
  let text = '';
  let page = null;
  let maxOffset = 0;
  const rewriter = new HTMLRewriter()
    .on('title', { text: (t) => void (title += t.text) })
    // Only to tell "no results" from "cannot read them". Not the text of the whole #results: text
    // handlers are slow (21 ms of CPU for 200 results, when the free plan gives 10 in all).
    .on('#results div:not(.result)', { text: (t) => void (text += t.text) })
    .on('#pagination a', {
      element(e) {
        const o = Number(/[?&]offset=(\d+)/.exec(decode(e.getAttribute('href') ?? ''))?.[1]);
        if (o > maxOffset) maxOffset = o;
      },
    })
    .on('a[href*="//web.archive.org/web/"]', { element: (e) => void (page = decode(e.getAttribute('href') ?? '')) })
    .on('a[href*="//web.archive.org/web/"] img[src*="//blob.gifcities.org/"]', {
      element(e) {
        const checksum = /\/([A-Z2-7]{32})(?:\.gif)?$/.exec(e.getAttribute('src') ?? '')?.[1];
        if (!checksum || !page) return;
        results.push({
          url_text: titleOf(page),
          checksum,
          width: Number(e.getAttribute('width')) || 0,
          height: Number(e.getAttribute('height')) || 0,
          page,
          gif: `https://blob.gifcities.org/gifcities/${checksum}.gif`,
        });
      },
    });
  await rewriter.transform(res).arrayBuffer();
  return { results, title: title.trim(), empty: /no results/i.test(text), maxOffset };
}

async function askGifCities(env, q, page) {
  const offset = (page - 1) * PAGE_SIZE;
  const url = `${UPSTREAM}?${new URLSearchParams({ q, offset: String(offset), page_size: String(PAGE_SIZE) })}`;
  const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT);
  let status;
  let read;
  try {
    const res = await fetch(url, { signal, headers: { 'User-Agent': env.USER_AGENT || 'circuitek-gif-search/1.0', Accept: 'text/html' } });
    status = res.status;
    if (status === 429) await res.body?.cancel();
    else read = await readPage(res);
  } catch (err) {
    if (signal.aborted) throw new ApiError(504, 'timeout');
    throw new ApiError(502, 'network_error');
  }
  if (status === 429 || /rate limit/i.test(read.title)) {
    await startCooldown(env);
    throw new ApiError(503, 'rate_limited');
  }
  if (status !== 200) throw new ApiError(502, 'upstream_error');
  // Nothing read, and the page does not say there is nothing: it has changed.
  if (!read.results.length && !read.empty) throw new ApiError(502, 'parse_error');
  const hasMore = read.results.length > 0 && page < MAX_PAGE && read.maxOffset > offset;
  return JSON.stringify({ results: read.results, page, hasMore });
}

/* ------------------------------------ requests ------------------------------------ */

async function search(url, env, ctx) {
  const q = normalize(url.searchParams.get('q') ?? '');
  const p = url.searchParams.get('page') ?? '1';
  if (!q || !/^\d{1,2}$/.test(p) || +p < 1 || +p > MAX_PAGE) throw new ApiError(400, 'bad_request');
  const key = `${KEY}/search?q=${encodeURIComponent(q)}&page=${+p}`;
  // KV keys are limited to 512 bytes: very long non-Latin searches are just not stored.
  const storable = key.length <= 512;
  const hit = storable ? await load(env, key) : null;
  if (hit) return { body: hit, cache: 'HIT' };
  if (await coolingDown(env)) throw new ApiError(503, 'rate_limited');
  const job = askGifCities(env, q, +p).then((body) => {
    if (storable) ctx.waitUntil(store(env, key, body, CACHE_TTL));
    return body;
  });
  // Goes on (and fills the cache) even if the app stops waiting.
  ctx.waitUntil(job.catch(() => {}));
  return { body: await job, cache: 'MISS' };
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') ?? '';
    const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const ok = allowed.includes(origin);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (ok) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Expose-Headers': 'X-Cache' });
    try {
      if (!ok) throw new ApiError(403, 'forbidden_origin');
      const url = new URL(request.url);
      if (url.pathname !== '/search') throw new ApiError(404, 'not_found');
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' } });
      if (request.method !== 'GET') throw new ApiError(405, 'method_not_allowed');
      const { body, cache } = await search(url, env, ctx);
      return new Response(body, { headers: { ...headers, 'X-Cache': cache } });
    } catch (err) {
      const e = err instanceof ApiError ? err : new ApiError(500, 'internal_error');
      return new Response(JSON.stringify({ reason: e.reason }), { status: e.status, headers });
    }
  },
};
