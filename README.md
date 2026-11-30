<div align="center">

# ⚡ circuitek ⚡

### Circuit bending para tus fotos, GIF y vídeos

# 👉 [**verdux0.github.io/circuitek**](https://verdux0.github.io/circuitek/) 👈

Se usa en el navegador. Sin instalar nada y sin cuenta.

<a href="https://verdux0.github.io/circuitek/"><img src="docs/capturas/06-texto.png" alt="circuitek con una imagen glitcheada y una capa de texto" width="100%"></a>

</div>

## Qué es circuitek

El *circuit bending* consiste en abrir un aparato electrónico y cortocircuitar sus componentes para que falle de forma creativa. circuitek hace eso con una cámara digital **simulada**: abres una imagen, conectas con cables los pines de su sensor y la foto se rompe como si la cámara estuviera puenteada.

- **Capas** de fotos, GIF animados, vídeos y texto, cada una con su propio circuito.
- **Hasta 5 cables** por capa y 15 puentes distintos, más cuatro etapas de la cámara que también se pueden estropear.
- **Repetible:** misma seed y mismos ajustes dan la misma imagen.
- **Exporta** a PNG, JPG, GIF y MP4.
- **Privado:** todo se procesa en tu equipo y tus imágenes no se suben. Solo el buscador de GIF usa internet, y únicamente envía lo que escribes en él.

## Cómo se instala

**No hace falta:** ábrelo en [verdux0.github.io/circuitek](https://verdux0.github.io/circuitek/). Necesitas un navegador actual con WebGL2. Está probado en Chrome.

Para tenerlo en tu ordenador, instala [Node.js](https://nodejs.org) 22.12 o superior y ejecuta:

```bash
git clone https://github.com/verdux0/circuitek.git
cd circuitek
npm install
npm run dev
```

Después abre `http://localhost:5173`.

| Orden | Para qué |
|---|---|
| `npm run build` | Genera la web en `dist/` |
| `npm run build:single` | Genera un único archivo, `dist-single/index.html`, que se abre con doble clic |
| `npm run dev:phone` | Abre circuitek en el móvil por tu red local |
| `npm test` | Pasa los tests |

El buscador de GIF puede usar un intermediario opcional en Cloudflare: [worker/README.md](worker/README.md).

## Cómo funciona el circuit bending por dentro

Una cámara digital lee su sensor (CCD) línea a línea y pasa la señal por varios chips hasta guardar un JPEG. circuitek imita ese camino, y cada paso se puede romper:

```mermaid
flowchart LR
  A[Capa] --> B[Sombras y brillos]
  B --> C[Cables del CCD]
  C --> D[Bus / ADC]
  D --> E[Buffer]
  E --> F[DSP]
  F --> G[JPEG y pixel sort]
  G --> H[Se mezcla con las demás capas]
```

Los pasos del CCD al DSP son *shaders* WebGL2: pequeños programas que la tarjeta gráfica ejecuta para cada píxel. El JPEG y el pixel sort van aparte, en un *Web Worker*.

### 1. Los cables

El chip tiene 6 pines, y cada uno controla algo distinto:

| Pin | Nombre | Qué controla |
|---|---|---|
| **SUB** | Substrate bias | Exposición y ganancia |
| **RG** | Reset gate | Saturación y bandas de color |
| **OD** | Output drain | Separación de los canales R, G y B |
| **TG** | Transfer gate | Tono y fase |
| **AB** | Anti-bloom drain | Señal de color |
| **HCLK** | Horizontal clock | Sincronía de las líneas |

Un cable une dos pines y mezcla sus señales. Con 6 pines salen **15 puentes**, cada uno con su propio fallo. Por ejemplo, `RG+TG` divide la imagen en bandas, gira el tono de cada una al azar e invierte algunas.

![Los 15 puentes](docs/capturas/13-los-15-puentes.png)

- **Se encadenan:** con varios cables, el segundo estropea lo que sale del primero. El orden importa.
- **Resistencia:** la intensidad de cada cable.
- **Effect:** la intensidad general. La fuerza de un cable es `Effect × resistencia × 1,5`.
- **Filter:** el carácter. Cambia según el puente: número de bandas, dirección, frecuencia…

### 2. Las etapas

Después del sensor, la señal pasa por otros cuatro chips:

| Etapa | Qué se rompe |
|---|---|
| **Bus / ADC** | Los bits de cada color: se pierden, se invierten, se rotan o se cruzan los canales |
| **Buffer** | La memoria: líneas mal alineadas, repetidas o con eco |
| **DSP** | El procesado: Bayer desalineado, color corrido, menos niveles o saturación desbordada |
| **JPEG** | El archivo: se corrompen bytes reales de un JPEG y se ordenan píxeles por brillo (*pixel sort*) |

La corrupción JPEG es auténtica: la imagen se comprime en 10 franjas, se cambian bytes de sus datos sin tocar las cabeceras y se vuelve a descomprimir.

![Las etapas](docs/capturas/14-las-etapas.png)

### 3. La seed

Todo el azar sale de un número, la **seed**. Cada cable y cada etapa obtienen de ella su propia secuencia, así que el resultado se puede repetir. El JPEG puede variar un poco entre navegadores, porque cada uno tiene su codificador.

### 4. El movimiento

Para animar, circuitek calcula los valores de cada fotograma a partir de la seed y del número de fotograma:

- **Parpadeo:** el ruido cambia en cada fotograma.
- **Deriva suave:** los controles oscilan y el bucle cierra sin saltos.
- **Saltos:** los controles saltan a otro valor y se mantienen.

### 5. La exportación

No se graba la pantalla: cada fotograma se vuelve a dibujar a la resolución elegida, con todas las etapas, y se codifica con [Mediabunny](https://mediabunny.dev) (MP4) o [gifenc](https://github.com/mattdesl/gifenc) (GIF). Al reproducir vídeos o GIF, el JPEG y el pixel sort solo se ven en pausa; al exportar se aplican siempre.

## La interfaz y sus herramientas

![La interfaz, con sus partes numeradas](docs/capturas/01-interfaz.png)

| Nº | Parte | Para qué |
|---|---|---|
| 1 | Menús | Archivo, edición, imagen, vista, paneles y atajos |
| 2 | Barra de reproducción | Reproducir, avanzar fotograma a fotograma, velocidad, bucle y volumen |
| 3 | Aleatorio (`R`), Variantes (`V`), Original (`B`) | Un circuito al azar, 8 versiones del actual, o ver la capa sin efectos |
| 4 | Chip CCD | Arrastra de un pin a otro para conectar un cable |
| 5 | Cables | Resistencia de cada cable y ✕ para quitarlo |
| 6 | Effect y Filter | Intensidad y carácter |
| 7 | Etapas | Bus, buffer, DSP y JPEG |
| 8 | Visor | Mueve, escala y gira las capas |
| 9 | Zoom | Acercar, alejar y encajar |
| 10 | Propiedades y Proyectos | Ajustes de la capa y proyectos guardados en el navegador |
| 11 | Capas | Orden, visibilidad, bloqueo, fusión y opacidad |
| 12 | Acciones de capa | Efectos, duplicar, texto (`T`), buscar GIF (`G`), importar (`I`) y borrar |

### Menús

![Los menús](docs/capturas/02-menus.png)

### Paneles

![Los paneles](docs/capturas/04-paneles.png)

### Circuito ampliado (`W`)

Los cables en grande, con lo que hace cada uno.

![El circuito ampliado, con cinco cables](docs/capturas/03-circuito.png)

### Variantes (`V`)

Ocho versiones del circuito actual. Toca una para quedártela.

![Variantes](docs/capturas/05-variantes.png)

### Estilo de capa

Sombras y resplandores. Desde el menú de cada capa (⋯) también puedes **copiar el estilo** o **clonar el circuito** y soldarlo en otra.

![Estilo de capa](docs/capturas/07-estilo-de-capa.png)

### Recortar (`C`) y recortar vídeo (`Shift+C`)

| Recortar el encuadre | Recortar la duración |
|---|---|
| ![Recortar](docs/capturas/08-recortar.png) | ![Recortar vídeo](docs/capturas/09-recortar-video.png) |

### Buscar GIF (`G`) y exportar

Busca entre los GIF de GeoCities que conserva [GifCities](https://gifcities.org) (Internet Archive). No tienen licencia clara y la búsqueda no filtra contenido adulto. *Los GIF de la captura son de ejemplo.*

| Buscar GIF | Exportar |
|---|---|
| ![Buscar GIF](docs/capturas/11-buscar-gif.png) | ![Exportar](docs/capturas/10-exportar.png) |

### En el móvil

![circuitek en el móvil](docs/capturas/12-movil.png)

---

Licencia [MIT](LICENSE) · [Código y fuentes de terceros](THIRD-PARTY.md) · Interfaz y modelo de pines inspirados en [Glitchy Camera](https://glitchycam.com); la corrupción JPEG, en [jpg-glitch](https://github.com/snorpey/jpg-glitch)
