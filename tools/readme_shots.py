"""
Screenshots of the README (docs/capturas), taken in a real Chrome from a build:

    npm run build && npx vite preview --port 4173
    python tools/readme_shots.py [url]

The GIF search is shown with made-up results: no request leaves the machine.
"""
import asyncio, base64, io, json, os, shutil, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import async_playwright

sys.path.insert(0, str(Path(__file__).parent))
from media_fixtures import RECORD_JS

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/"
OUT = Path(__file__).parent.parent / "docs" / "capturas"
OUT.mkdir(parents=True, exist_ok=True)
CHROME = next(c for c in [os.environ.get("GLITCH_CHROME"), "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", shutil.which("google-chrome")] if c and Path(c).exists())
BG = (37, 37, 37)

def font(size):
    for f in ("C:/Windows/Fonts/segoeui.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()

LOOK = {"v": 2, "seed": 77, "effect": 38, "filter": 35, "stages": {}, "cables": [
    {"a": "RG", "b": "TG", "amount": 60}, {"a": "OD", "b": "HCLK", "amount": 55}, {"a": "SUB", "b": "OD", "amount": 70}]}

async def settle(pg, ms=350):
    await pg.wait_for_timeout(ms)
    for _ in range(80):
        if not await pg.evaluate("document.getElementById('busy').classList.contains('on')"):
            break
        await pg.wait_for_timeout(50)
    await pg.wait_for_timeout(150)

async def app(b, w=1440, h=900, mobile=False, look=LOOK, sample=True):
    ctx = await b.new_context(viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1, color_scheme="dark")
    pg = await ctx.new_page()
    await pg.goto(URL)
    await pg.wait_for_function("!!window.__glitch")
    if sample:
        await pg.evaluate("window.__glitch.loadSample()")
        await settle(pg, 600)
        if look:
            await pg.evaluate("s => window.__glitch.setState(s)", look)
        await settle(pg)
    return pg

async def quiet(pg):
    """No toast in the picture."""
    await pg.add_style_tag(content="#toast{display:none!important}")

async def shot(pg, name, clip=None):
    await quiet(pg)
    await pg.screenshot(path=str(OUT / name), clip=clip)
    print(name, flush=True)

async def grab(pg, sel=None, clip=None):
    await quiet(pg)
    data = await (pg.locator(sel).first.screenshot() if sel else pg.screenshot(clip=clip))
    return Image.open(io.BytesIO(data)).convert("RGB")

def row(items, name, title_h=34, gap=18):
    """Pictures side by side, each with its title."""
    W = sum(im.width for _, im in items) + gap * (len(items) + 1)
    H = max(im.height for _, im in items) + title_h + gap * 2
    out = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(out)
    x = gap
    for t, im in items:
        d.text((x, gap - 4), t, fill=(213, 213, 213), font=font(19))
        out.paste(im, (x, gap + title_h))
        x += im.width + gap
    out.save(OUT / name, optimize=True)
    print(name, flush=True)

def grid(items, cols, cell, name, gap=12, title_h=28):
    tiles = [(t, im.resize((cell, round(im.height * cell / im.width)), Image.LANCZOS)) for t, im in items]
    h = max(im.height for _, im in tiles) + title_h
    rows = -(-len(tiles) // cols)
    out = Image.new("RGB", (cols * (cell + gap) + gap, rows * (h + gap) + gap), BG)
    d = ImageDraw.Draw(out)
    for i, (t, im) in enumerate(tiles):
        x, y = gap + i % cols * (cell + gap), gap + i // cols * (h + gap)
        d.text((x, y), t, fill=(213, 213, 213), font=font(16))
        out.paste(im, (x, y + title_h))
    out.save(OUT / name, optimize=True)
    print(name, flush=True)

BADGES = """items => { for (const [n, sel, ax, ay] of items) {
  const e = document.querySelector(sel); if (!e) { console.error('missing', sel); continue; }
  const r = e.getBoundingClientRect(); const d = document.createElement('div'); d.textContent = n;
  d.style.cssText = `position:fixed;left:${r.left + r.width * ax - 14}px;top:${r.top + r.height * ay - 14}px;width:28px;height:28px;border-radius:50%;background:#ff4a1c;color:#fff;font:700 15px/28px sans-serif;text-align:center;z-index:99999;box-shadow:0 0 0 3px #fff8,0 2px 8px #000`;
  document.body.append(d); } }"""

async def frame(pg):
    url = await pg.evaluate("document.getElementById('screen').toDataURL('image/png')")
    return Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--autoplay-policy=no-user-gesture-required"])

        # ---- the whole interface, numbered ----
        pg = await app(b)
        await pg.locator(".layer-row").first.click(); await settle(pg)
        await pg.evaluate(BADGES, [
            ["1", "#menus", 1.06, 0.5], ["2", "#mb-seek", 0.5, 0.5], ["3", ".fx-tools", 1.06, 0.5], ["4", ".pcb-mini", 1.06, 0.5],
            ["5", ".rw-list-mini", 1.06, 0.5], ["6", ".ctl-main", 1.06, 0.5], ["7", "#stages", 1.06, 0.09], ["8", "#stage", 0.5, 0.5],
            ["9", "#view-hud", 1.08, 0.5], ["10", "#layer-props", 0.9, 0.08], ["11", ".layer-list", 0.62, 0.12], ["12", ".layers-foot", 0.4, -0.35]])
        await shot(pg, "01-interfaz.png"); await pg.context.close()

        # ---- menus ----
        pg = await app(b); await pg.locator(".layer-row").first.click()
        items = []
        for t in ("Archivo", "Editar", "Imagen", "Ver", "Ventana"):
            await pg.locator(".menu-title", has_text=t).click(); await pg.wait_for_timeout(250)
            items.append((t, await grab(pg, ".menu-drop"))); await pg.keyboard.press("Escape"); await pg.wait_for_timeout(120)
        row(items, "02-menus.png")
        await pg.context.close()

        # ---- circuit, enlarged, with five cables ----
        five = {**LOOK, "effect": 30, "cables": LOOK["cables"] + [{"a": "AB", "b": "HCLK", "amount": 35}, {"a": "RG", "b": "AB", "amount": 40}]}
        pg = await app(b, look=five); await pg.keyboard.press("w"); await settle(pg)
        box = await pg.locator(".sheet-backdrop:not([hidden]) .sheet").first.bounding_box()
        await shot(pg, "03-circuito.png", clip=box); await pg.context.close()

        # ---- panels ----
        pg = await app(b, 1440, 1900, look={**five, "stages": {"buffer": {"on": True, "p": {"stride": 6, "echo": 25}}}})
        await pg.locator(".layer-row").first.click(); await settle(pg)
        items = [("Efectos", await grab(pg, "#dock-panel-effects")), ("Etapas", await grab(pg, "#dock-panel-stages")), ("Propiedades", await grab(pg, "#dock-panel-properties"))]
        await pg.locator(".dock-tab", has_text="Movimiento").click(); await settle(pg)
        items.insert(1, ("Movimiento", await grab(pg, "#dock-panel-motion")))
        items.append(("Capas", await grab(pg, "#dock-panel-layers")))
        items = [(t, im.crop((0, 0, im.width, min(im.height, 720)))) for t, im in items]
        row(items, "04-paneles.png"); await pg.context.close()

        # ---- variants ----
        pg = await app(b); await pg.keyboard.press("v"); await pg.wait_for_timeout(2500); await settle(pg)
        await shot(pg, "05-variantes.png", clip=await pg.locator("#variants .sheet").bounding_box()); await pg.context.close()

        # ---- text and layer style ----
        pg = await app(b)
        await pg.evaluate("window.__glitch.addText()"); await settle(pg); await pg.keyboard.press("Escape"); await settle(pg)
        r = pg.locator(".layer-row", has=pg.locator(".layer-name", has_text="T ·")).first
        await shot(pg, "06-texto.png")
        await r.locator('[data-row-act="style"]').click(); await settle(pg)
        for lab in ("Sombra paralela", "Resplandor exterior"):
            await pg.locator(f'.st-item input[aria-label="Activar {lab}"]').check(); await settle(pg)
        await shot(pg, "07-estilo-de-capa.png"); await pg.context.close()

        # ---- crop ----
        pg = await app(b); await pg.locator("#stage").click(position={"x": 5, "y": 5}); await pg.keyboard.press("c"); await settle(pg)
        await shot(pg, "08-recortar.png"); await pg.context.close()

        # ---- video: trim and export ----
        pg = await app(b, sample=False)
        data = await pg.evaluate(RECORD_JS, {"w": 1280, "h": 720, "secs": 4, "mime": "video/webm;codecs=vp9,opus", "audio": True})
        f = Path(tempfile.gettempdir()) / "clip.webm"; f.write_bytes(base64.b64decode(data))
        await pg.set_input_files("#file", str(f)); await pg.wait_for_function("(window.__glitch.media()?.players.length ?? 0) >= 1"); await settle(pg, 900)
        await pg.evaluate("s => window.__glitch.setState(s)", LOOK); await settle(pg)
        await pg.keyboard.press("Shift+C"); await pg.wait_for_selector(".win-trim"); await pg.wait_for_timeout(1500)
        for k, v in (("start", "1"), ("end", "3")):
            await pg.fill(f'[data-n="{k}"]', v); await pg.locator(f'[data-n="{k}"]').press("Tab")
        await pg.wait_for_timeout(500); await shot(pg, "09-recortar-video.png"); await pg.keyboard.press("Escape"); await settle(pg)
        await pg.locator(".menu-title", has_text="Archivo").click(); await pg.get_by_text("Exportar como", exact=True).hover(); await pg.wait_for_timeout(300)
        await pg.locator(".menu-item", has_text="MP4").first.click(); await pg.wait_for_selector("#ex-go"); await settle(pg, 900)
        await shot(pg, "10-exportar.png"); await pg.context.close()

        # ---- GIF search (made-up results) ----
        pg = await app(b)
        def gif(i):
            fr = []
            for k in range(6):
                im = Image.new("RGB", (96, 96), (24, 24, 28)); d = ImageDraw.Draw(im)
                for j in range(5):
                    c = [(255, 74, 28), (255, 176, 31), (255, 45, 120), (47, 184, 255), (176, 107, 255)][(i + j) % 5]
                    y = (j * 20 + k * 4 + i * 7) % 100
                    d.rectangle([(i * 13 + j * 9) % 50, y, 60 + (i * 11 + j * 17) % 36, y + 8], fill=c)
                fr.append(im)
            o = io.BytesIO(); fr[0].save(o, "GIF", save_all=True, append_images=fr[1:], duration=90, loop=0); return o.getvalue()
        B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
        res = [{"url_text": f"ejemplo {i}", "width": 96, "height": 96, "page": "https://web.archive.org/web/2009/http://geocities.com/x", "checksum": "A" * 29 + B32[i // 32] + B32[i % 32] + "A"} for i in range(200)]
        cors = {"access-control-allow-origin": "*"}
        fake = json.dumps({"results": res, "page": 1, "hasMore": True})
        await pg.route("https://*.workers.dev/**", lambda r: r.fulfill(status=200, headers={**cors, "content-type": "application/json"}, body=fake))
        await pg.route("https://gifcities.archive.org/**", lambda r: r.fulfill(status=200, headers={**cors, "content-type": "application/json"}, body=json.dumps(res)))
        async def blob(r):
            i = r.request.url[-7:-5]
            await r.fulfill(status=200, headers={**cors, "content-type": "image/gif"}, body=gif(B32.index(i[0]) * 32 + B32.index(i[1])))
        await pg.route("https://blob.gifcities.org/**", blob)
        await pg.keyboard.press("g"); await pg.fill("#gs-q", "glitch"); await pg.keyboard.press("Enter"); await pg.wait_for_selector(".gs-tile"); await pg.wait_for_timeout(1500)
        await shot(pg, "11-buscar-gif.png"); await pg.context.close()

        # ---- phone ----
        phones = []
        pg = await app(b, 390, 844, True); phones.append(("Visor", await grab(pg)))
        await pg.locator(".dock-icons button").first.click(); await settle(pg, 600); phones.append(("Efectos", await grab(pg)))
        await pg.locator(".rw-expand").click(); await settle(pg); phones.append(("Circuito", await grab(pg)))
        row([(t, im.resize((390, 844), Image.LANCZOS)) for t, im in phones], "12-movil.png"); await pg.context.close()

        # ---- the 15 bridges and the stages, one by one ----
        pg = await app(b, look=None)
        none = {"v": 2, "seed": 1337, "effect": 45, "filter": 50, "cables": [], "stages": {}}
        async def render(s):
            await pg.evaluate("s => window.__glitch.setState(s)", s); await settle(pg, 250); return await frame(pg)
        pairs = [("SUB", "RG", "Overflow de ganancia"), ("SUB", "OD", "Split por exposición"), ("SUB", "TG", "Fase solar"), ("SUB", "AB", "Quemado mono"), ("SUB", "HCLK", "Arrastre de línea"),
                 ("RG", "OD", "Poster partido"), ("RG", "TG", "Franjas de tono"), ("RG", "AB", "Duotono fantasma"), ("RG", "HCLK", "Desgarro de bloques"), ("OD", "TG", "Error de fase NTSC"),
                 ("OD", "AB", "Caída de canal"), ("OD", "HCLK", "Jitter RGB"), ("TG", "AB", "Croma de bordes"), ("TG", "HCLK", "Ondulación de sync"), ("AB", "HCLK", "Sync perdido")]
        tiles = [("Sin cables", await render(none))]
        for x, y, n in pairs:
            tiles.append((f"{x}+{y} · {n}", await render({**none, "cables": [{"a": x, "b": y, "amount": 100}]})))
        grid(tiles, 4, 300, "13-los-15-puentes.png")
        st = [("Bus · menos bits", "bus", {"bits": 2}), ("Bus · ruido", "bus", {"xor": 60}), ("Buffer · stride", "buffer", {"stride": 14}), ("Buffer · overflow", "buffer", {"repeat": 60}),
              ("DSP · Bayer", "proc", {"bayer": 90}), ("DSP · sangrado", "proc", {"bleed": 90}), ("JPEG · corrupción", "enc", {"jpg": 60, "quality": 20, "gens": 2}), ("JPEG · pixel sort", "enc", {"sort": 70, "sortLen": 80, "sortDir": 2})]
        grid([(t, await render({**none, "stages": {i: {"on": True, "p": pr}}})) for t, i, pr in st], 4, 300, "14-las-etapas.png")
        await b.close()

asyncio.run(main())
