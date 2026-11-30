# Worker del buscador de GIF

Intermediario entre circuitek y `gifcities.org/search`, que no permite CORS. Si falla o no está configurado, circuitek usa la API antigua como siempre.

```
GET /search?q=skull&page=1  →  { results: [{ url_text, checksum, width, height, page, gif }], page, hasMore }
```

`X-Cache: HIT | MISS` dice si salió de la caché. Errores: `{ "reason": … }` con 400 `bad_request`, 403 `forbidden_origin`, 404 `not_found`, 405 `method_not_allowed`, 502 `parse_error` / `upstream_error` / `network_error`, 503 `rate_limited` y 504 `timeout`.

## Desplegar

```
cd worker
npm install
npx wrangler login      # una vez
npx wrangler deploy     # la primera vez crea el espacio KV y da la dirección
```

Después, pon la dirección (`https://circuitek-gifs.<tu-cuenta>.workers.dev`) en **`src/gifsearch/config.ts`** (`ADDRESS`), compila y publica circuitek. Con `ADDRESS` vacío no se usa el Worker.

Si publicas circuitek en otro dominio, añádelo a `ALLOWED_ORIGINS` en `wrangler.toml` (esquema y dominio, sin ruta) y vuelve a desplegar.

## Caché

- 7 días por búsqueda (minúsculas, sin espacios sobrantes) y página. Los errores no se guardan.
- Dos capas: Cache API y Workers KV. **La Cache API no funciona en `*.workers.dev`**, solo con un dominio propio; por eso hace falta KV, que además es global. El plan gratuito de KV da 1000 escrituras y 100 000 lecturas al día; si se agotan, las búsquedas siguen funcionando sin caché.
- Con el aviso de límite de gifcities.org, 10 minutos sin llamarle (lo ya guardado se sigue sirviendo). Entre centros de datos la pausa puede tardar alrededor de un minuto en verse.
- Para vaciarla, cambia `KEY` en `src/index.js`.

## Qué se lee de gifcities.org

No hay JSON en la página: es HTML de servidor (comprobado el 30-11-2026).

| Dato | De dónde |
|---|---|
| Resultado | `a[href*="//web.archive.org/web/"] img[src*="//blob.gifcities.org/"]` (imagen dentro de un enlace a la Wayback Machine; las decoraciones no lo llevan) |
| Checksum y GIF | las 32 letras del `src` |
| Página original | el `href` del enlace |
| Tamaño | `width` y `height` de la imagen |
| Título | no existe: son las palabras de la dirección de la página |
| ¿Hay más? | el mayor `offset=` de los enlaces de `#pagination` |
| Sin resultados | el texto «no results» dentro de `#results div:not(.result)` |
| Límite | estado 429 o `<title>` con «rate limit» (según el aviso conocido: no se ha provocado) |

La web pagina con `offset` y `page_size` (máximo 400). **Ignora `page`.**

Si empieza a devolver `parse_error`, compara esa tabla con el HTML actual y ajusta `readPage()` en `src/index.js`.

## Pruebas

- `npm test`: el Worker en workerd con gifcities.org simulado.
- `npm run dev`: en `http://localhost:8787`, contra gifcities.org de verdad. Hay que mandar un `Origin` permitido: `curl -i -H "Origin: http://localhost:5173" "http://localhost:8787/search?q=skull"`.
- `tools/verify_gifworker.py` (raíz): el panel en Chrome y la vuelta a la API con cada fallo.
