// The Worker inside workerd (miniflare), with gifcities.org faked: no request leaves the machine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, beforeEach, test } from 'node:test';
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';

const file = (n) => readFileSync(new URL(n, import.meta.url), 'utf8');
const RESULTS = file('./fixtures/results.html'); // a real page (30-11-2026), cut to 4 results
const EMPTY = file('./fixtures/empty.html'); // a real page without results
const ORIGIN = 'https://circuitek.test';

let upstream;
let calls = [];
let mf;
let n = 0;
const word = () => `word${++n}`;
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

// A fresh instance per test: the pause lives in the isolate, the cache and KV.
beforeEach(async () => {
  await mf?.dispose();
  calls = [];
  upstream = () => html(RESULTS);
  mf = new Miniflare(convertV4MiniflareOptions({
    modules: [{ type: 'ESModule', path: fileURLToPath(new URL('../src/index.js', import.meta.url)) }],
    modulesRoot: fileURLToPath(new URL('../src', import.meta.url)),
    compatibilityDate: '2026-11-01',
    kvNamespaces: ['GIF_CACHE'],
    bindings: { ALLOWED_ORIGINS: `https://other.test, ${ORIGIN}`, USER_AGENT: 'circuitek-test' },
    outboundService: async (req) => {
      calls.push({ url: req.url, ua: req.headers.get('user-agent') });
      return upstream(req);
    },
  }));
  await mf.ready;
});
after(() => mf?.dispose());

const get = async (path, origin = ORIGIN, init = {}) => {
  const r = await mf.dispatchFetch(`https://w.test${path}`, { ...init, headers: origin ? { Origin: origin } : {} });
  const text = await r.text();
  return { status: r.status, h: r.headers, body: text ? JSON.parse(text) : null };
};
const search = (q, page) => get(`/search?${new URLSearchParams({ q, ...(page ? { page: String(page) } : {}) })}`);
const settle = () => new Promise((r) => setTimeout(r, 150));

test('reads results, in order, with the fields of the old API', async () => {
  const r = await search('skull');
  assert.equal(r.status, 200);
  assert.equal(r.body.results.length, 4);
  const want = [...RESULTS.matchAll(/blob\.gifcities\.org\/gifcities\/([A-Z2-7]{32})\.gif/g)].map((m) => m[1]);
  assert.deepEqual(r.body.results.map((x) => x.checksum), want);
  for (const x of r.body.results) {
    assert.match(x.page, /^https:\/\/web\.archive\.org\/web\/\d+\/http/);
    assert.equal(x.gif, `https://blob.gifcities.org/gifcities/${x.checksum}.gif`);
    assert.ok(x.width > 0 && x.height > 0 && typeof x.url_text === 'string');
  }
  assert.equal(calls[0].ua, 'circuitek-test');
});

test('pages with offset / page_size and says whether there are more', async () => {
  assert.equal((await search('skull', 2)).body.hasMore, true); // the fixture links to offset 400
  assert.match(calls[0].url, /offset=200&page_size=200$/);
  assert.equal((await search('skull', 3)).body.hasMore, false);
});

test('entities in addresses are decoded', async () => {
  upstream = () => html(RESULTS.replace(/href="https:\/\/web\.archive\.org\/web\/[^"]*"/, 'href="https://web.archive.org/web/2009/http://geocities.com/a?x=1&amp;y=2.html"'));
  assert.equal((await search(word())).body.results[0].page, 'https://web.archive.org/web/2009/http://geocities.com/a?x=1&y=2.html');
});

test('a second equal search comes from the cache, whatever its spelling', async () => {
  const a = await search('Under   Construction ');
  await settle();
  const b = await search(' under construction', 1);
  assert.deepEqual([a.h.get('x-cache'), b.h.get('x-cache'), calls.length], ['MISS', 'HIT', 1]);
  assert.deepEqual(a.body, b.body);
  await search('under construction', 2);
  assert.equal(calls.length, 2);
});

test('KV alone is enough (the Cache API does nothing on *.workers.dev), for 7 days', async () => {
  const kv = await mf.getKVNamespace('GIF_CACHE');
  await search('skull');
  await settle();
  const { keys } = await kv.list();
  assert.deepEqual(keys.map((k) => k.name), ['v1/search?q=skull&page=1']);
  const days = (keys[0].expiration - Date.now() / 1000) / 86400;
  assert.ok(days > 6.9 && days <= 7.01, `${days}`);
  await kv.put('v1/search?q=onlykv&page=1', JSON.stringify({ results: [], page: 1, hasMore: false }));
  assert.equal((await search('onlykv')).h.get('x-cache'), 'HIT');
});

test('no results: 200, empty list', async () => {
  upstream = () => html(EMPTY);
  const r = await search(word());
  assert.deepEqual([r.status, r.body], [200, { results: [], page: 1, hasMore: false }]);
});

const LIMITS = [
  ['HTTP 429', () => html('slow down', 429)],
  ['its title, with HTTP 200', () => html('<html><head><title>Rate limit reached</title></head><body>wait</body></html>')],
];
for (const [name, reply] of LIMITS) {
  test(`rate limit by ${name}: 503, then gifcities.org is left alone`, async () => {
    await search('cached');
    await settle();
    upstream = reply;
    const a = await search(word());
    assert.deepEqual([a.status, a.body.reason, a.h.get('access-control-allow-origin')], [503, 'rate_limited', ORIGIN]);
    await settle();
    upstream = () => html(RESULTS);
    const before = calls.length;
    const b = await search(word());
    assert.deepEqual([b.status, b.body.reason, calls.length], [503, 'rate_limited', before]);
    assert.equal((await search('cached')).h.get('x-cache'), 'HIT'); // what is stored still works
    const kv = await mf.getKVNamespace('GIF_CACHE');
    const left = Number(await kv.get('v1/cooldown')) - Date.now();
    assert.ok(left > 590e3 && left <= 600e3, `${left}`);
  });
}

test('the pause is shared through storage with other isolates', async () => {
  const kv = await mf.getKVNamespace('GIF_CACHE');
  await kv.put('v1/cooldown', String(Date.now() + 60e3));
  assert.equal((await search(word())).body.reason, 'rate_limited');
  assert.equal(calls.length, 0);
});

const FAILURES = [
  ['changed HTML with results', () => html(RESULTS.replaceAll('blob.gifcities.org', 'img.example.org')), 502, 'parse_error'],
  ['a page that is something else', () => html('<html><title>GifCities</title>maintenance</html>'), 502, 'parse_error'],
  ['upstream 500', () => html('oops', 500), 502, 'upstream_error'],
  ['network failure', () => { throw new Error('down'); }, 502, null],
];
for (const [name, reply, status, reason] of FAILURES) {
  test(`${name}: ${status}, never cached`, async () => {
    upstream = reply;
    const q = word();
    const a = await search(q);
    assert.equal(a.status, status);
    if (reason) assert.equal(a.body.reason, reason);
    await settle();
    upstream = () => html(RESULTS);
    const b = await search(q);
    assert.deepEqual([b.status, b.h.get('x-cache')], [200, 'MISS']);
  });
}

test('slow gifcities.org: 504 timeout', { timeout: 30000 }, async () => {
  upstream = () => new Promise((r) => setTimeout(() => r(html(RESULTS)), 17000));
  const r = await search(word());
  assert.deepEqual([r.status, r.body.reason], [504, 'timeout']);
});

test('only the allowed origins, never *', async () => {
  for (const o of ['https://evil.test', `${ORIGIN}.evil.test`, 'null', '']) {
    const r = await get('/search?q=skull', o);
    assert.deepEqual([r.status, r.body.reason, r.h.get('access-control-allow-origin')], [403, 'forbidden_origin', null]);
  }
  assert.equal((await get('/search?q=skull', 'https://other.test')).h.get('access-control-allow-origin'), 'https://other.test');
  assert.equal(calls.length, 1);
});

test('bad requests do not reach gifcities.org', async () => {
  for (const p of ['/search', '/search?q=%20', '/search?q=a&page=0', '/search?q=a&page=51', '/search?q=a&page=x']) assert.equal((await get(p)).status, 400);
  assert.equal((await get('/other?q=a')).status, 404);
  assert.equal((await get('/search?q=a', ORIGIN, { method: 'POST' })).status, 405);
  assert.equal(calls.length, 0);
});
