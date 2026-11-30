"""
«Recortar vídeo…» checks, in a real Chrome:

    python tools/verify_trim.py [url] [outdir]
"""
import asyncio, os, shutil, sys, tempfile, time
from pathlib import Path
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).parent))
from media_fixtures import make_fixtures
from verify_media import MEDIA_ARGS, open_with, info, grab, mad, settle

CHROME = next(c for c in [os.environ.get("GLITCH_CHROME"), r"C:\Program Files\Google\Chrome\Application\chrome.exe", "/usr/bin/google-chrome", shutil.which("google-chrome")] if c and Path(c).exists())
CHROME_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

async def menu(pg):
    await pg.locator(".menu-title", has_text="Imagen").click()
    return pg.get_by_text("Recortar vídeo…", exact=True)

async def set_range(pg, start, end):
    for k, v in (("start", start), ("end", end)):
        if v is not None:
            await pg.fill(f'[data-n="{k}"]', str(v))
            await pg.locator(f'[data-n="{k}"]').press("Tab")

async def cut(pg):
    t = time.time()
    await pg.click(".win-trim .win-ok")
    await pg.wait_for_function("!document.querySelector('.win-trim') || /No se pudo/.test(document.querySelector('.trim-progress').textContent)", timeout=60000)
    err = await pg.evaluate("document.querySelector('.win-trim .trim-progress')?.textContent ?? ''")
    await settle(pg, 400)
    return time.time() - t, err

async def frame_at(pg, t):
    await pg.evaluate("t => { const s = document.querySelector('#media-pool video'); s.currentTime = t; }", t)
    await settle(pg, 500)
    return await grab(pg)

async def main():
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/"
    out = Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.gettempdir())
    res = []
    def check(n, ok, d=""):
        res.append(bool(ok)); print(("PASS " if ok else "FAIL ") + n + (f"  ({d})" if d else ""), flush=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=CHROME_ARGS + MEDIA_ARGS)
        ctx, pg = await open_with(b, url, None)
        fx = await make_fixtures(pg, Path(tempfile.gettempdir()) / "ge-trim")
        item = await menu(pg)
        check("menú: desactivado sin vídeo", await item.evaluate("e => !!e.closest('[aria-disabled=true], [disabled], .disabled')"))
        await ctx.close()
        errors = []
        for name in ("clip-720.webm", "clip-720.mp4", "rotado-90.mp4"):
            if name not in fx:
                print("SKIP", name); continue
            ctx, pg = await open_with(b, url, fx[name], errors=errors)
            d0 = (await info(pg))["duration"]
            size0 = await pg.evaluate("(v => [v.videoWidth, v.videoHeight])(document.querySelector('#media-pool video'))")
            ref = await frame_at(pg, 1.2)
            ref0 = await frame_at(pg, 0.02)
            await (await menu(pg)).click()
            await pg.wait_for_selector(".win-trim")
            await pg.wait_for_timeout(900)
            check(f"{name}: sin cambios, botón desactivado", await pg.locator(".win-trim .win-ok").is_disabled())
            strip = await pg.evaluate("(() => { const c = document.querySelector('.trim-strip'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n / (d.length / 4); })()")
            check(f"{name}: miniaturas", strip > 0.95, f"{strip:.2f}")
            # drag the end handle, then keyboard
            h = await pg.locator('.trim-handle[data-k="end"]').bounding_box()
            await pg.mouse.move(h["x"] + 4, h["y"] + 20); await pg.mouse.down()
            await pg.mouse.move(h["x"] - 120, h["y"] + 20, steps=5); await pg.mouse.up()
            v = float(await pg.input_value('[data-n="end"]'))
            check(f"{name}: arrastrar el fin", 0.5 < v < d0 - 0.2, f"{v}")
            await pg.locator('.trim-handle[data-k="start"]').press("PageUp")
            v = float(await pg.input_value('[data-n="start"]'))
            check(f"{name}: teclado", abs(v - 1) < 0.02, f"{v}")
            await set_range(pg, 1.2, 2.2)
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(out / f"trim-{name}.png"))
            # preview stays inside the range
            await pg.locator('.trim-handle[data-k="start"]').press(" ")
            ts = []
            for _ in range(16):
                await pg.wait_for_timeout(100); ts.append(await pg.evaluate("document.querySelector('.trim-video').currentTime"))
            check(f"{name}: la vista previa no sale del rango", min(ts) > 1.1 and max(ts) < 2.35 and len(set(ts)) > 4, f"{min(ts):.2f}–{max(ts):.2f}")
            secs, err = await cut(pg)
            m = await info(pg)
            check(f"{name}: recortado a 1 s (recodifica)", not err and abs(m["duration"] - 1) < 0.08, f"{m['duration']:.3f} s en {secs:.1f} s {err}")
            size1 = await pg.evaluate("(v => [v.videoWidth, v.videoHeight])(document.querySelector('#media-pool video'))")
            check(f"{name}: mismo tamaño", size0 == size1, f"{size0} {size1}")
            got = await frame_at(pg, 0.0)
            near, far = mad(ref, got), mad(ref0, got)
            check(f"{name}: empieza en el fotograma pedido", near < 6 and near < far / 2, f"{near:.1f} frente a {far:.1f}")
            await pg.keyboard.press("Control+z"); await settle(pg, 1200)
            m = await info(pg)
            check(f"{name}: deshacer", abs(m["duration"] - d0) < 0.05, f"{m['duration']:.2f}")
            # cut only the end: copied without re-encoding
            await (await menu(pg)).click(); await pg.wait_for_selector(".win-trim")
            await set_range(pg, None, 1.5)
            secs, err = await cut(pg)
            m = await info(pg)
            check(f"{name}: recortar solo el final", not err and abs(m["duration"] - 1.5) < 0.15, f"{m['duration']:.3f} s en {secs:.1f} s {err}")
            # cancel while working
            await pg.keyboard.press("Control+z"); await settle(pg, 1200)
            await pg.keyboard.press("Shift+C"); await pg.wait_for_selector(".win-trim")
            await set_range(pg, 0.7, None)
            await pg.click(".win-trim .win-ok"); await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(1500)
            m = await info(pg)
            check(f"{name}: Esc cancela", abs(m["duration"] - d0) < 0.05 and not await pg.locator(".win-trim").count(), f"{m['duration']:.2f}")
            await ctx.close()
        check("sin errores de consola", not errors, "; ".join(errors[:3]))
        ctx, pg = await open_with(b, url, fx["anim.gif"])
        item = await menu(pg)
        check("menú: desactivado con un GIF", await item.evaluate("e => !!e.closest('[aria-disabled=true], [disabled], .disabled')"))
        await ctx.close()
        # phone
        ctx, pg = await open_with(b, url, fx["clip-720.webm"], 390, 844, mobile=True)
        await (await menu(pg)).tap(); await pg.wait_for_selector(".win-trim"); await pg.wait_for_timeout(900)
        fits = await pg.evaluate("(() => { const r = document.querySelector('.win-trim').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && document.querySelector('.win-trim .win-body').scrollWidth <= document.querySelector('.win-trim .win-body').clientWidth; })()")
        await pg.screenshot(path=str(out / "trim-phone.png"))
        check("móvil: cabe en pantalla", fits)
        await b.close()
    print(f"\n{sum(res)}/{len(res)} OK")
    sys.exit(0 if all(res) else 1)

asyncio.run(main())
