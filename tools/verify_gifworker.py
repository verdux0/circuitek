"""
GIF search through the Worker, in a real Chrome with the network faked: order, paging, and the
return to the old API on every failure. Needs a build that points to http://127.0.0.1:8787:

    VITE_GIF_WORKER_URL=http://127.0.0.1:8787 npx vite build --outDir <dir>   (and serve <dir>)
    python tools/verify_gifworker.py <url>
"""
import asyncio, json, os, shutil, sys
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.async_api import async_playwright

CHROME = next(c for c in [os.environ.get("GLITCH_CHROME"), "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", shutil.which("google-chrome")] if c and Path(c).exists())
B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
GIF = b"GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\x00\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;"
W = "http://127.0.0.1:8787"
API = "https://gifcities.archive.org"

def items(tag, a, n):
    return [{"url_text": f"{tag} {i}", "weight": i, "gif": "x", "width": 20, "height": 20, "page": "https://web.archive.org/web/2009/http://geocities.com/x",
             "checksum": "A" * 27 + ("W" if tag == "worker" else "Q") + "".join(B32[(i >> s) & 31] for s in (0, 5, 10)) + "A"} for i in range(a, a + n)]

async def main():
    url = sys.argv[1]
    res = []
    def check(n, ok, d=""):
        res.append(bool(ok)); print(("PASS " if ok else "FAIL ") + n + (f"  ({d})" if d else ""), flush=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME)
        async def panel(worker, api_ok=True):
            ctx = await b.new_context(viewport={"width": 1200, "height": 900})
            pg = await ctx.new_page()
            log = {"w": [], "a": [], "err": []}
            pg.on("pageerror", lambda e: log["err"].append(str(e)))
            async def w(route, req):
                page = int(parse_qs(urlparse(req.url).query)["page"][0]); log["w"].append(page)
                await worker(route, page)
            async def a(route, req):
                limit = int(parse_qs(urlparse(req.url).query)["limit"][0]); log["a"].append(limit)
                if not api_ok: return await route.abort()
                await route.fulfill(status=200, headers={"access-control-allow-origin": "*", "content-type": "application/json"}, body=json.dumps(items("api", 0, min(limit, 1500))))
            await pg.route(W + "/**", w); await pg.route(API + "/**", a)
            await pg.route("https://blob.gifcities.org/**", lambda r: r.fulfill(status=200, body=GIF, headers={"access-control-allow-origin": "*", "content-type": "image/gif"}))
            await pg.goto(url); await pg.wait_for_load_state("networkidle")
            await pg.evaluate("document.activeElement.blur()"); await pg.keyboard.press("g"); await pg.wait_for_selector("#gs-q", state="visible")
            return ctx, pg, log
        async def ask(pg, q="skull"):
            await pg.fill("#gs-q", q); await pg.keyboard.press("Enter"); await pg.wait_for_selector(".gs-tile", timeout=15000)
            await pg.wait_for_timeout(200)
        titles = lambda pg: pg.evaluate("[...document.querySelectorAll('.gs-pick')].map(b => b.getAttribute('aria-label').replace('Usar GIF: ', ''))")
        status = lambda pg: pg.evaluate("[document.querySelector('#gs-status').textContent, document.querySelector('#gs-status').dataset.kind]")
        async def more(pg, n):
            for _ in range(n):
                if await pg.locator("#gs-more").is_hidden(): break
                await pg.evaluate("document.querySelector('#gs-more').click()"); await pg.wait_for_timeout(120)
        cors = {"access-control-allow-origin": "*", "content-type": "application/json"}
        good = lambda last=3: (lambda r, page: r.fulfill(status=200, headers=cors, body=json.dumps({"results": items("worker", 1000 - page * 200, 200), "page": page, "hasMore": page < last})))

        ctx, pg, log = await panel(good()); await ask(pg)
        t = await titles(pg)
        check("el Worker responde: se usan sus resultados, en su orden", t[:3] == ["worker 800", "worker 801", "worker 802"], str(t[:3]))
        check("solo la página 1 y nada a la API", log["w"] == [1] and not log["a"], str(log))
        lazy = await pg.evaluate("[...document.querySelectorAll('.gs-tile img')].map(i => i.loading)")
        check("imágenes lazy salvo las 8 primeras", lazy.count("eager") == 8 and set(lazy[8:]) == {"lazy"})
        st = await status(pg); check("estado: de 200+", "de 200+" in st[0], st[0])
        await more(pg, 60); await pg.wait_for_timeout(600); await more(pg, 60)
        n = await pg.locator(".gs-tile").count()
        check("bajando: páginas 1, 2 y 3, 600 GIF, sin API", log["w"] == [1, 2, 3] and n == 600 and not log["a"], f"{log['w']} {n}")
        await ask(pg, "otra"); k = len(log["w"]); await ask(pg, "skull")
        check("volver a una búsqueda: de memoria", len(log["w"]) == k)
        check("sin errores de página", not log["err"], str(log["err"])); await ctx.close()

        async def slow(r, page):
            await asyncio.sleep(8)
            try: await good()(r, page)
            except Exception: pass
        fails = {
            "dirección incorrecta": lambda r, page: r.abort("namenotresolved"),
            "sin CORS": lambda r, page: r.fulfill(status=403, body="{}"),
            "503 rate_limited": lambda r, page: r.fulfill(status=503, headers=cors, body='{"reason":"rate_limited"}'),
            "502 parse_error": lambda r, page: r.fulfill(status=502, headers=cors, body='{"reason":"parse_error"}'),
            "504 timeout": lambda r, page: r.fulfill(status=504, headers=cors, body='{"reason":"timeout"}'),
            "HTML en vez de JSON": lambda r, page: r.fulfill(status=200, headers=cors, body="<html>"),
            "sin resultados": lambda r, page: r.fulfill(status=200, headers=cors, body='{"results":[],"page":1,"hasMore":false}'),
            "lento (8 s)": slow,
        }
        for name, w in fails.items():
            ctx, pg, log = await panel(w)
            t0 = asyncio.get_event_loop().time(); await ask(pg); dt = asyncio.get_event_loop().time() - t0
            t, st = await titles(pg), await status(pg)
            check(f"{name}: API antigua, sin error a la vista", t[0] == "api 0" and log["a"] == [300] and st[1] == "" and not log["err"], f"{dt:.1f}s {st} {log}")
            if "lento" in name: check("lento: espera unos 6 s", 5.8 < dt < 7.5, f"{dt:.1f}s")
            await more(pg, 60); await pg.wait_for_timeout(500); await more(pg, 60)
            n = await pg.locator(".gs-tile").count()
            check(f"{name}: sigue hasta 1200 como siempre", log["a"] == [300, 1200] and n == 1200 and len(log["w"]) == 1, f"{log} {n}")
            await ctx.close()

        # the line under «Buscando…»
        ctx, pg, log = await panel(slow)
        await pg.fill("#gs-q", "skull"); await pg.keyboard.press("Enter")
        seen = []
        for _ in range(130):
            s = await pg.evaluate("(e => e.hidden ? '' : e.textContent)(document.querySelector('#gs-step'))")
            if not seen or seen[-1] != s: seen.append(s)
            if "· 3 s" in s and len(sys.argv) > 2: await pg.screenshot(path=os.path.join(sys.argv[2], "gif-paso.png"))
            if await pg.locator(".gs-tile").count(): break
            await pg.wait_for_timeout(60)
        check("paso a paso: gifcities.org → aviso de espera → buscador original", any("Preguntando a gifcities" in s for s in seen) and any("pruebo con" in s for s in seen), " | ".join(seen))
        check("al terminar, la línea desaparece", await pg.locator("#gs-step").is_hidden())
        await ctx.close()
        ctx, pg, log = await panel(slow)
        await pg.fill("#gs-q", "skull"); await pg.keyboard.press("Enter"); await pg.wait_for_selector("#gs-step", state="visible")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        check("cerrar el panel para el contador", await pg.evaluate("document.querySelector('#gs-step').hidden"))
        await ctx.close()
        async def half(r, page):
            await (good() if page == 1 else fails["503 rate_limited"])(r, page)
        ctx, pg, log = await panel(half); await ask(pg)
        await more(pg, 60); await pg.wait_for_timeout(600); await more(pg, 60); await pg.wait_for_timeout(600); await more(pg, 60)
        t, st = await titles(pg), await status(pg)
        check("falla en la página 2: conserva los 200 y sigue con la API", t[0] == "worker 800" and t[200] == "api 0" and len(t) == 1400 and log["a"] == [300, 1200] and st[1] == "", f"{len(t)} {log} {st}")
        await ctx.close()
        ctx, pg, log = await panel(fails["503 rate_limited"], api_ok=False)
        await pg.fill("#gs-q", "x"); await pg.keyboard.press("Enter"); await pg.wait_for_selector(".gs-retry", timeout=9000)
        check("si fallan los dos: el error de siempre, con Reintentar", (await status(pg))[1] == "error"); await ctx.close()
        await b.close()
    print(f"\n{sum(res)}/{len(res)} OK"); sys.exit(0 if all(res) else 1)

asyncio.run(main())
