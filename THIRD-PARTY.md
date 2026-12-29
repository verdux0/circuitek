# Código de terceros

La app se publica bajo licencia **MIT** (ver `LICENSE`).

Salvo lo indicado en «Código adaptado», circuitek no copia ni adapta código de terceros dentro de `src/`: lo demás se usa **sin modificar**, como dependencia de npm, y se incluye en el build (también en `build:single`) sin CDN. Los algoritmos de dithering (Bayer 4×4 y Floyd–Steinberg, `src/export/dither.ts`) son de dominio público y están escritos desde cero.

## Código adaptado

**Vtrim**, https://github.com/MhdBssd/Vtrim, MIT. La lógica de los tiradores de «Recortar vídeo…» (`src/ui/trimdialog.ts` y `moveTrim` en `src/media/trim.ts`) está adaptada de `src/components/Vtrim.vue`: de Vue a DOM, con Pointer Events y teclado.

```text
Copyright (c) 2021

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE
OR OTHER DEALINGS IN THE SOFTWARE.
```

## Exportación (GIF / MP4)

| Paquete | Versión | Autor | URL | Licencia | Uso |
|---|---|---|---|---|---|
| mediabunny | 1.66.8 | Vanilagy | https://github.com/Vanilagy/mediabunny | MPL-2.0 | Muxer MP4/WebM sobre WebCodecs, lectura de fotogramas exactos y del audio del vídeo original, recorte de vídeos (API Conversion), parser para las pruebas |
| gifenc | 1.0.3 | Matt DesLauriers | https://github.com/mattdesl/gifenc | MIT | Cuantización de paleta (PnnQuant) y escritor GIF89a con NETSCAPE2.0 |
| omggif | 1.0.10 | Dean McNamee | https://github.com/deanm/omggif | MIT | Decodificar GIF animados donde no hay `ImageDecoder` (Safari en iOS) |

**Sobre la MPL-2.0 de Mediabunny:** es un copyleft *por archivo*. Obliga a ofrecer el código fuente de los archivos de Mediabunny que se distribuyen, y de sus modificaciones si las hubiera. Aquí se distribuyen sin modificar dentro del bundle, y su fuente es la del paquete publicado en npm y en el repositorio de arriba. No afecta a la licencia del resto del código de la app.

## Buscador de GIFs (servicio, no código)

| Servicio | URL | Condiciones |
|---|---|---|
| GifCities · Internet Archive | https://gifcities.org · API `https://gifcities.archive.org/api/v1/gifsearch` · imágenes `https://blob.gifcities.org` | Se usa como servicio remoto. **No se copia ni adapta su código**: la app del servidor (`internetarchive/gifcities`, https://github.com/internetarchive/gifcities, AGPL-3.0, Python + plantillas) no tiene un cliente JavaScript reutilizable, y meter código AGPL obligaría a relicenciar toda la app. El cliente de `src/gifsearch/client.ts` está escrito desde cero. Uso sujeto a las [condiciones del Internet Archive](https://archive.org/about/terms.php). Los GIF archivados **no tienen licencia clara**: quien los use o publique es responsable de hacerlo. |

## Resto de la app

| Paquete | Versión | Autor | URL | Licencia |
|---|---|---|---|---|
| konva | 10.14.0 | Anton Lavrenov | https://github.com/konvajs/konva | MIT |
| sortablejs | 1.15.7 | SortableJS | https://github.com/SortableJS/Sortable | MIT |
| idb-keyval | 6.3.0 | Jake Archibald | https://github.com/jakearchibald/idb-keyval | Apache-2.0 |
| lucide | 1.96.0 | Lucide Contributors | https://github.com/lucide-icons/lucide | ISC |
| @vitejs/plugin-basic-ssl (solo desarrollo, `dev:phone`) | 2.3.0 | Vite team | https://github.com/vitejs/vite-plugin-basic-ssl | MIT |
| @fontsource/* (Nunito, JetBrains Mono, Anton, Bebas Neue, VT323, Press Start 2P, Space Mono, Permanent Marker, Playfair Display) | 5.3.1 | Fontsource y los autores de cada fuente | https://fontsource.org | OFL-1.1 (fuentes) / MIT (paquetes) |

<!-- fonts:start -->
## Biblioteca de tipografías (generado por `tools/fonts/build-catalog.mjs`; no editar a mano)

399 familias, todas con licencia abierta que permite redistribuirlas. El copyright de cada familia y el texto de su licencia van con las fuentes en [`public/fonts/LICENSES.txt`](public/fonts/LICENSES.txt) (la OFL exige distribuirlos juntos). Origen de los archivos: paquetes de Fontsource en npm (vía el espejo de jsDelivr), sin modificar. Del catálogo de Photopea solo se tomaron nombres y categorías.

| Familia | Licencia | Autor / copyright | Paquete |
|---|---|---|---|
| Aboreto | OFL-1.1 | Copyright 2022 The Aboreto Project Authors (https://github.com/domija/Aboreto) | @fontsource/aboreto@5.3.0 |
| Abril Fatface | OFL-1.1 | Copyright (c) 2011, Copyright (c) 2011, TypeTogether (www.type-together.com info@type-together.com), with Reserved Font Names "Abril" and "Abril Fatface" | @fontsource/abril-fatface@5.3.0 |
| ADLaM Display | OFL-1.1 | Copyright (c) 2022 by Microsoft. All rights reserved. | @fontsource/adlam-display@5.3.0 |
| Aguafina Script | OFL-1.1 | Copyright (c) 2007 Angel Koziupa (sudtipos@sudtipos.com), Copyright (c) 2007 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Aguafina Script" | @fontsource/aguafina-script@5.3.0 |
| Alex Brush | OFL-1.1 | Copyright 2011 The Alex Brush Project Authors (https://github.com/googlefonts/alex-brush) | @fontsource/alex-brush@5.3.0 |
| Alfa Slab One | OFL-1.1 | Copyright 2016 The Alfa Slab One Project Authors (http://www.jmsole.cl / info@jmsole.cl), with Reserved Font Name "Alfa Slab". | @fontsource/alfa-slab-one@5.3.0 |
| Alkatra | OFL-1.1 | Copyright 2022 The Alkatra Project Authors (https://github.com/suman51284/Alkatra) | @fontsource-variable/alkatra@5.3.0 |
| Allerta Stencil | OFL-1.1 | Copyright (c) 2009, Matt McInerney <matt@pixelspread.com> with Reserved Font Name Allerta. | @fontsource/allerta-stencil@5.3.0 |
| Allison | OFL-1.1 | Copyright 2020 The Allison Project Authors (https://github.com/googlefonts/allison) | @fontsource/allison@5.3.0 |
| Allura | OFL-1.1 | Copyright 2010 The Allura Project Authors (https://github.com/googlefonts/allura) | @fontsource/allura@5.3.0 |
| Amatic SC | OFL-1.1 | Copyright 2015 The Amatic SC Project Authors (https://github.com/googlefonts/AmaticSC) AmaticSC-Bold.ttf: Copyright 2015 The Amatic SC Project Authors (https:// | @fontsource/amatic-sc@5.3.0 |
| Amita | OFL-1.1 | Copyright (c) 2014, Eduardo Rodriguez Tunni. Copyright (c) 2000, Modular Infotech, Pune, INDIA. All rights reserved. Copyright (c) 2011 by Brian J. Bonislawsky  | @fontsource/amita@5.3.0 |
| Angkor | OFL-1.1 | Copyright 2020 The Angkor Project Authors (https://github.com/danhhong/Angkor) | @fontsource/angkor@5.3.0 |
| Annie Use Your Telescope | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com) | @fontsource/annie-use-your-telescope@5.3.0 |
| Anonymous Pro | OFL-1.1 | Copyright (c) Mark Simonson 2009-2010. All rights reserved. AnonymousPro-Italic.ttf: Copyright (c) Mark Simonson 2009-2010. All rights reserved. AnonymousPro-Bo | @fontsource/anonymous-pro@5.3.0 |
| Anton | OFL-1.1 | Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git) | @fontsource/anton@5.3.0 |
| Anybody | OFL-1.1 | Copyright 2020 The Anybody Project Authors (https://github.com/Etcetera-Type-Co/Anybody) Anybody-Italic[wdth,wght].ttf: Copyright 2020 The Anybody Project Autho | @fontsource-variable/anybody@5.3.0 |
| Architects Daughter | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com) | @fontsource/architects-daughter@5.3.0 |
| Archivo | OFL-1.1 | Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo) Archivo-Italic[wdth,wght].ttf: Copyright 2020 The Archivo Project Authors ( | @fontsource-variable/archivo@5.3.0 |
| Arimo | OFL-1.1 | Copyright 2020 The Arimo Project Authors (https://github.com/googlefonts/arimo) Arimo-Italic[wght].ttf: Copyright 2020 The Arimo Project Authors (https://github | @fontsource-variable/arimo@5.3.0 |
| Arizonia | OFL-1.1 | Copyright 2007-2021 The Arizonia Project Authors (https://github.com/googlefonts/arizonia) | @fontsource/arizonia@5.3.0 |
| Assistant | OFL-1.1 | Copyright 2020 The Assistant Project Authors (https://github.com/hafontia/Assistant). Copyright 2010 The Source Sans Pro Authors (https://github.com/adobe-fonts | @fontsource-variable/assistant@5.3.0 |
| Atma | OFL-1.1 | Copyright 2015 The Atma Project Authors (www.black-foundry.com) Atma-Regular.ttf: Copyright 2015 The Atma Project Authors (www.black-foundry.com) Atma-Medium.tt | @fontsource/atma@5.3.0 |
| Audiowide | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Audiowide" | @fontsource/audiowide@5.3.0 |
| Averia Libre | OFL-1.1 | Copyright (c) 2011, Dan Sayers (i@iotic.com), with Reserved Font Name 'Averia' and 'Averia Libre'. AveriaLibre-LightItalic.ttf: Copyright (c) 2011, Dan Sayers ( | @fontsource/averia-libre@5.3.0 |
| Averia Serif Libre | OFL-1.1 | Copyright (c) 2011, Dan Sayers (i@iotic.com), with Reserved Font Name 'Averia' and 'Averia Libre'. AveriaSerifLibre-LightItalic.ttf: Copyright (c) 2011, Dan Say | @fontsource/averia-serif-libre@5.3.0 |
| Azeret Mono | OFL-1.1 | Copyright 2021 The Azeret Project Authors (https://github.com/displaay/azeret) AzeretMono-Italic[wght].ttf: Copyright 2021 The Azeret Project Authors (https://g | @fontsource-variable/azeret-mono@5.3.0 |
| Bad Script | OFL-1.1 | Copyright 2011 The Bad Script Project Authors (https://github.com/alexeiva/badscript) | @fontsource/bad-script@5.3.0 |
| Baloo 2 | OFL-1.1 | Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2) | @fontsource-variable/baloo-2@5.3.0 |
| Balsamiq Sans | OFL-1.1 | Copyright 2011 The Balsamiq Sans Project Authors (https://github.com/balsamiq/balsamiqsans) BalsamiqSans-Italic.ttf: Copyright 2011 The Balsamiq Sans Project Au | @fontsource/balsamiq-sans@5.3.0 |
| Bangers | OFL-1.1 | Copyright 2010 The Bangers Project Authors (https://github.com/googlefonts/bangers) | @fontsource/bangers@5.3.0 |
| Barlow | OFL-1.1 | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) Barlow-ThinItalic.ttf: Copyright 2017 The Barlow Project Authors (https://github.com/j | @fontsource/barlow@5.3.0 |
| Barlow Condensed | OFL-1.1 | Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow) BarlowCondensed-ThinItalic.ttf: Copyright 2017 The Barlow Project Authors (https://git | @fontsource/barlow-condensed@5.3.0 |
| Barriecito | OFL-1.1 | Copyright 2018 The Barriecito Project Authors (https://github.com/Omnibus-Type/Barrio/Barriecito) | @fontsource/barriecito@5.3.0 |
| Bebas Neue | OFL-1.1 | Copyright 2019 The Bebas Neue Project Authors (https://github.com/dharmatype/Bebas-Neue) | @fontsource/bebas-neue@5.3.0 |
| Bellota Text | OFL-1.1 | Copyright 2019 The Bellota Project Authors (https://github.com/kemie/Bellota-Font) BellotaText-LightItalic.ttf: Copyright 2019 The Bellota Project Authors (http | @fontsource/bellota-text@5.3.0 |
| Berkshire Swash | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Berkshire Swash" | @fontsource/berkshire-swash@5.3.0 |
| Beth Ellen | OFL-1.1 | Copyright 2019 The Beth Ellen Project Authors (https://github.com/googlefonts/BethEllen) | @fontsource/beth-ellen@5.3.0 |
| Bevan | OFL-1.1 | Copyright 2016 The Bevan Project Authors (https://github.com/googlefonts/BevanFont) Bevan-Italic.ttf: Copyright 2016 The Bevan Project Authors (https://github.c | @fontsource/bevan@5.3.0 |
| Big Shoulders | OFL-1.1 | Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders) | @fontsource-variable/big-shoulders@5.3.0 |
| Big Shoulders Stencil | OFL-1.1 | Copyright 2019 The Big Shoulders Project Authors (https://github.com/xotypeco/big_shoulders) | @fontsource-variable/big-shoulders-stencil@5.3.0 |
| Birthstone | OFL-1.1 | Copyright 2019 The Birthstone Project Authors (https://github.com/googlefonts/birthstone) | @fontsource/birthstone@5.3.0 |
| Bitter | OFL-1.1 | Copyright 2011 The Bitter Project Authors (https://github.com/solmatas/BitterPro) Bitter-Italic[wght].ttf: Copyright 2011 The Bitter Project Authors (https://gi | @fontsource-variable/bitter@5.3.0 |
| Black Ops One | OFL-1.1 | Copyright 2022 The PinyonScript Project Authors (https://github.com/SorkinType/Black-Ops) | @fontsource/black-ops-one@5.3.0 |
| Boldonse | OFL-1.1 | Copyright 2024 The Boldonse Project Authors (https://github.com/googlefonts/boldonse) | @fontsource/boldonse@5.3.0 |
| Boogaloo | OFL-1.1 | Copyright (c) 2011, John Vargas Beltran (www.johnvargasbeltran.com/john.vargasbeltran@gmail.com), with Reserved Font Name "Boogaloo". | @fontsource/boogaloo@5.3.0 |
| Bowlby One | OFL-1.1 | Copyright (c) 2011 by vernon adams (vern@newtypography.co.uk), with Reserved Font Names "Bowlby" "Bowlby One" and "Bowlby One SC". This Font Software is license | @fontsource/bowlby-one@5.3.0 |
| Bowlby One SC | OFL-1.1 | Copyright (c) 2011, vernon adams (vern@newtypography.co.uk), with Reserved Font Names "Bowlby" | @fontsource/bowlby-one-sc@5.3.0 |
| Bricolage Grotesque | OFL-1.1 | Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage) | @fontsource-variable/bricolage-grotesque@5.3.0 |
| Bubblegum Sans | OFL-1.1 | Copyright (c) 2011 Angel Koziupa (sudtipos@sudtipos.com), Copyright (c) 2011 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Bubblegum Sans" | @fontsource/bubblegum-sans@5.3.0 |
| Bungee | OFL-1.1 | Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee) | @fontsource/bungee@5.3.0 |
| Bungee Inline | OFL-1.1 | Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee) | @fontsource/bungee-inline@5.3.0 |
| Bungee Shade | OFL-1.1 | Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee) | @fontsource/bungee-shade@5.3.0 |
| Bungee Spice | OFL-1.1 | Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee) | @fontsource/bungee-spice@5.3.0 |
| Bungee Tint | OFL-1.1 | Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee) | @fontsource/bungee-tint@5.3.0 |
| Bytesized | OFL-1.1 | Copyright 2024 The Bytesized Project Authors (https://github.com/balt-dev/bytesized-gf) | @fontsource/bytesized@5.3.0 |
| Cabin | OFL-1.1 | Copyright 2018 The Cabin Project Authors (https://github.com/impallari/Cabin) Cabin-Italic[wdth,wght].ttf: Copyright 2018 The Cabin Project Authors (https://git | @fontsource-variable/cabin@5.3.0 |
| Cabin Sketch | OFL-1.1 | Copyright 2011 The Cabin Project Authors (impallari@gmail.com), with Reserved Font Name "Cabin", "Cabin Sketch". CabinSketch-Bold.ttf: Copyright 2011 The Cabin  | @fontsource/cabin-sketch@5.3.0 |
| Cairo | OFL-1.1 | Copyright 2009 The Cairo Project Authors (https://github.com/Gue3bara/Cairo) | @fontsource-variable/cairo@5.3.0 |
| Calistoga | OFL-1.1 | Copyright 2019 The Calistoga Project Authors (https://github.com/SorkinType/Calistoga) | @fontsource/calistoga@5.3.0 |
| Calligraffitti | Apache-2.0 | Copyright (c) 2010 by Open Window. All rights reserved. | @fontsource/calligraffitti@5.3.0 |
| Caprasimo | OFL-1.1 | Copyright 2023 The Caprasimo Project Authors (https://github.com/docrepair-fonts/caprasimo-fonts). | @fontsource/caprasimo@5.3.0 |
| Carter One | OFL-1.1 | Copyright (c) 2011 by vernon adams. All rights reserved. | @fontsource/carter-one@5.3.0 |
| Caveat | OFL-1.1 | Copyright 2014 The Caveat Project Authors (https://github.com/googlefonts/caveat) | @fontsource-variable/caveat@5.3.0 |
| Caveat Brush | OFL-1.1 | Copyright 2015 Google Inc. All Rights Reserved. | @fontsource/caveat-brush@5.3.0 |
| Cedarville Cursive | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/cedarville-cursive@5.3.0 |
| Changa | OFL-1.1 | Copyright 2018 The Changa Project Authors (https://github.com/eliheuer/changa-vf) | @fontsource-variable/changa@5.3.0 |
| Chango | OFL-1.1 | Copyright (c) 2011 Fontstage (info@fontstage.com), with Reserved Font Name "Chango" | @fontsource/chango@5.3.0 |
| Charm | OFL-1.1 | Copyright 2018 The Charm Project Authors (https://github.com/cadsondemak/charm) Charm-Bold.ttf: Copyright 2018 The Charm Project Authors (https://github.com/cad | @fontsource/charm@5.3.0 |
| Chelsea Market | OFL-1.1 | Copyright (c) 2011 by Font Diner, Inc DBA Tart Workshop (diner@fontdiner.com) with Reseved Font Name "Chelsea Market" | @fontsource/chelsea-market@5.3.0 |
| Cherry Bomb One | OFL-1.1 | Copyright 2019 The Cherry Bomb Project Authors (https://github.com/satsuyako/CherryBomb) | @fontsource/cherry-bomb-one@5.3.0 |
| Chewy | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved. | @fontsource/chewy@5.3.0 |
| Chivo | OFL-1.1 | Copyright 2019 The Chivo Project Authors (https://github.com/Omnibus-Type/Chivo) Chivo-Italic[wght].ttf: Copyright 2019 The Chivo Project Authors (https://githu | @fontsource-variable/chivo@5.3.0 |
| Chonburi | OFL-1.1 | Copyright (c) 2015, Cadson Demak (info@cadsondemak.com) | @fontsource/chonburi@5.3.0 |
| Cinzel Decorative | OFL-1.1 | Copyright 2012 Natanael Gama (info@ndiscovered.com), with Reserved Font Name 'Cinzel' CinzelDecorative-Bold.ttf: Copyright 2012 Natanael Gama (info@ndiscovered. | @fontsource/cinzel-decorative@5.3.0 |
| Coda | OFL-1.1 | Copyright (c) 2010-2012, Vernon Adams (vern@newtypography.co.uk), with Reserved Font Names "Coda" Coda-ExtraBold.ttf: Copyright (c) 2010-2012, Vernon Adams (ver | @fontsource/coda@5.3.0 |
| Coiny | OFL-1.1 | Copyright 2015 Marcelo Magalhaes (marcelommp@gmail.com @marcelommp) | @fontsource/coiny@5.3.0 |
| Comfortaa | OFL-1.1 | Copyright 2011 The Comfortaa Project Authors (https://github.com/alexeiva/comfortaa), with Reserved Font Name "Comfortaa". | @fontsource-variable/comfortaa@5.3.0 |
| Comic Neue | OFL-1.1 | Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue) ComicNeue-LightItalic.ttf: Copyright 2014 The Comic Neue Project Authors  | @fontsource/comic-neue@5.3.0 |
| Comic Relief | OFL-1.1 | Copyright 2013 The Comic Relief Project Authors (https://github.com/loudifier/Comic-Relief) ComicRelief-Bold.ttf: Copyright 2013 The Comic Relief Project Author | @fontsource/comic-relief@5.3.0 |
| Coming Soon | Apache-2.0 | Copyright (c) 2010 by Open Window. All rights reserved. | @fontsource/coming-soon@5.3.0 |
| Concert One | OFL-1.1 | Copyright (c) 2011, 2011 Johan Kallas (johankallas@gmail.com), Copyright (c) 2011, 2011 Mihkel Virkus (mihkelvirkus@gmail.com), with Reserved Font Name Concert. | @fontsource/concert-one@5.3.0 |
| Cookie | OFL-1.1 | Copyright (c) 2011 by Ania Kruk (hello@aniakruk.com), with Reserved Font Name Cookie. | @fontsource/cookie@5.3.0 |
| Corben | OFL-1.1 | Copyright (c) 2010, 2011 by vernon adams (vern@newtypography.co.uk) with Reserved Font Name 'Corben'. Corben-Bold.ttf: Copyright (c) 2010, 2011 by vernon adams  | @fontsource/corben@5.3.0 |
| Corinthia | OFL-1.1 | Copyright 2010 The Corinthia Project Authors (https://github.com/googlefonts/corinthia) Corinthia-Bold.ttf: Copyright 2010 The Corinthia Project Authors (https: | @fontsource/corinthia@5.3.0 |
| Cormorant Garamond | OFL-1.1 | Copyright 2015 The Cormorant Project Authors (github.com/CatharsisFonts/Cormorant) CormorantGaramond-Italic[wght].ttf: Copyright 2015 The Cormorant Project Auth | @fontsource-variable/cormorant-garamond@5.3.0 |
| Courgette | OFL-1.1 | Copyright (c) 2012, Sorkin Type Co (www.sorkintype.com eben@eyebytes.com) with Reserved Font Name "Courgette". | @fontsource/courgette@5.3.0 |
| Courier Prime | OFL-1.1 | Copyright 2015 The Courier Prime Project Authors (https://github.com/quoteunquoteapps/CourierPrime). CourierPrime-Italic.ttf: Copyright 2015 The Courier Prime P | @fontsource/courier-prime@5.3.0 |
| Cousine | OFL-1.1 | Copyright 2026 The Cousine Project Authors (https://github.com/googlefonts/cousine) Cousine-Italic.ttf: Copyright 2026 The Cousine Project Authors (https://gith | @fontsource/cousine@5.3.0 |
| Covered By Your Grace | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com) | @fontsource/covered-by-your-grace@5.3.0 |
| Creepster | OFL-1.1 | Copyright (c) 2011, Font Diner, Inc (diner@fontdiner.com), with Reserved Font Names "Creepster" | @fontsource/creepster@5.3.0 |
| Croissant One | OFL-1.1 | Copyright (c) 2012, Eduardo Tunni (http://www.tipo.net.ar edu@tipo.net.ar), with Reserved Font Name 'Croissant' | @fontsource/croissant-one@5.3.0 |
| Cutive Mono | OFL-1.1 | Copyright 2012 The Cutive Project Authors (https://github.com/googlefonts/cutivemono) | @fontsource/cutive-mono@5.3.0 |
| Damion | OFL-1.1 | Copyright 2014 The Damion Project Authors (https://github.com/googlefonts/damionFont) | @fontsource/damion@5.3.0 |
| Dancing Script | OFL-1.1 | Copyright 2016 The Dancing Script Project Authors (https://github.com/googlefonts/DancingScript), with Reserved Font Name 'Dancing Script'. | @fontsource-variable/dancing-script@5.3.0 |
| Danfo | OFL-1.1 | Copyright 2024 The Tac Project Authors (https://github.com/Afrotype/Danfo) | @fontsource/danfo@5.3.0 |
| Dawning of a New Day | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/dawning-of-a-new-day@5.3.0 |
| Dela Gothic One | OFL-1.1 | Copyright 2020 The Dela Gothic Project Authors (https://github.com/syakuzen/DelaGothic) | @fontsource/dela-gothic-one@5.3.0 |
| Delicious Handrawn | OFL-1.1 | Copyright 2022 The Delicious Handrawn Project Authors (https://github.com/alphArtype/Delicious-Handrawn) | @fontsource/delicious-handrawn@5.3.0 |
| Delius | OFL-1.1 | Copyright (c) 2010 by Natalia Raices (nraices@gmail.com). All rights reserved. | @fontsource/delius@5.3.0 |
| DM Mono | OFL-1.1 | Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono) DMMono-LightItalic.ttf: Copyright 2020 The DM Mono Project Authors (http | @fontsource/dm-mono@5.3.0 |
| DM Sans | OFL-1.1 | Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts) DMSans-Italic[opsz,wght].ttf: Copyright 2014 The DM Sans Project Authors (h | @fontsource-variable/dm-sans@5.3.0 |
| DM Serif Display | OFL-1.1 | Copyright 2014 - 2017 Adobe Systems Incorporated (http://www.adobe.com/), with Reserved Font Name 'Source'. Copyright 2019 Google LLC. DMSerifDisplay-Italic.ttf | @fontsource/dm-serif-display@5.3.0 |
| DotGothic16 | OFL-1.1 | Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16/) | @fontsource/dotgothic16@5.3.1 |
| DynaPuff | OFL-1.1 | Copyright 2021 The DynaPuff Project Authors (https://github.com/googlefonts/dynapuff) | @fontsource-variable/dynapuff@5.3.0 |
| Eater | OFL-1.1 | Copyright (c) 2011, Vernon Adams DBA Typomondo (vern@newtypography.co.uk), with Reserved Font Name "Eater" | @fontsource/eater@5.3.0 |
| EB Garamond | OFL-1.1 | Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12) EBGaramond-Italic[wght].ttf: Copyright 2017 The EB Garamond Projec | @fontsource-variable/eb-garamond@5.3.0 |
| Emblema One | OFL-1.1 | Copyright (c) 2011 by Sorkin Type Co with Reserved Font Names "Emblema" and "Emblema One" | @fontsource/emblema-one@5.3.0 |
| Ephesis | OFL-1.1 | Copyright 2004-2021 The Ephesis Project Authors (https://github.com/googlefonts/ephesis) | @fontsource/ephesis@5.3.0 |
| Faster One | OFL-1.1 | Copyright 2012 The Faster Project Authors (https://github.com/etunni/faster), with Reserved Font Name 'Faster' | @fontsource/faster-one@5.3.0 |
| Figtree | OFL-1.1 | Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree) Figtree-Italic[wght].ttf: Copyright 2022 The Figtree Project Authors (https | @fontsource-variable/figtree@5.3.0 |
| Finger Paint | OFL-1.1 | Copyright (c) 2011 by Ralph du Carrois, with Reserved Font Name 'Finger Paint' | @fontsource/finger-paint@5.3.0 |
| Fira Code | OFL-1.1 | Copyright 2014-2020 The Fira Code Project Authors (https://github.com/tonsky/FiraCode) | @fontsource-variable/fira-code@5.3.0 |
| Fira Mono | OFL-1.1 | Google Inc. | @fontsource/fira-mono@5.3.0 |
| Fira Sans | OFL-1.1 | Google Inc. | @fontsource/fira-sans@5.3.0 |
| Fjalla One | OFL-1.1 | Copyright 2012 The Fjalla Project Authors (https://github.com/SorkinType/FjallaOne) | @fontsource/fjalla-one@5.3.0 |
| Flow Circular | OFL-1.1 | Copyright 2020 The Flow Project Authors (https://github.com/HYPD/flow-typeface) | @fontsource/flow-circular@5.3.0 |
| Foldit | OFL-1.1 | Copyright 2021-2022 The Foldit Font Project Authors (https://www.github.com/sophiadesign/GF-Foldit) | @fontsource-variable/foldit@5.3.0 |
| Fondamento | OFL-1.1 | Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Fondamento" Fondamento-Italic.ttf: Copyrigh | @fontsource/fondamento@5.3.0 |
| Forum | OFL-1.1 | Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com>. This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is avai | @fontsource/forum@5.3.0 |
| Francois One | OFL-1.1 | Copyright 2011 The Francois One Project Authors (contact@sansoxygen.com) | @fontsource/francois-one@5.3.0 |
| Fraunces | OFL-1.1 | Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces) Fraunces-Italic[SOFT,WONK,opsz,wght].ttf: Copyright 2020 The Fraunces Project Au | @fontsource-variable/fraunces@5.3.0 |
| Fredericka the Great | OFL-1.1 | Copyright (c) 2011 by Font Diner, Inc DBA Tart Workshop (diner@fontdiner.com) with Reseved Font Name "Fredericka the Great" | @fontsource/fredericka-the-great@5.3.0 |
| Freehand | OFL-1.1 | Copyright 2020 The Freehand Project Authors (https://github.com/danhhong/Freehand) | @fontsource/freehand@5.3.0 |
| Fruktur | OFL-1.1 | Copyright 2022 The Fruktur Project Authors (https://github.com/SorkinType/Fruktur) Fruktur-Italic.ttf: Copyright 2022 The Fruktur Project Authors (https://githu | @fontsource/fruktur@5.3.0 |
| Fugaz One | OFL-1.1 | Copyright (c) 2011 by LatinoType Limitada (info@latinotype.com), with Reserved Font Names "Fugaz" and "Fugaz One" | @fontsource/fugaz-one@5.3.0 |
| Funnel Display | OFL-1.1 | Copyright 2023 The Funnel Project Authors (https://github.com/Dicotype/Funnel) | @fontsource-variable/funnel-display@5.3.0 |
| Fuzzy Bubbles | OFL-1.1 | Copyright 2005 The Fuzzy Bubbles Project Authors (https://github.com/googlefonts/fuzzy-bubbles) FuzzyBubbles-Bold.ttf: Copyright 2005 The Fuzzy Bubbles Project  | @fontsource/fuzzy-bubbles@5.3.0 |
| Gabarito | OFL-1.1 | Copyright 2023 The Gabarito Project Authors (https://github.com/naipefoundry/gabarito) | @fontsource-variable/gabarito@5.3.0 |
| Gaegu | OFL-1.1 | Copyright 2018 The Gaegu Project Authors Gaegu-Regular.ttf: Copyright 2018 The Gaegu Project Authors Gaegu-Bold.ttf: Copyright 2018 The Gaegu Project Authors | @fontsource/gaegu@5.3.0 |
| Geist | OFL-1.1 | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font) Geist-Italic[wght].ttf: Copyright 2024 The Geist Project Authors (https://github | @fontsource-variable/geist@5.3.0 |
| Geist Mono | OFL-1.1 | Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git) GeistMono-Italic[wght].ttf: Copyright 2024 The Geist Project Authors (https: | @fontsource-variable/geist-mono@5.3.0 |
| Geo | OFL-1.1 | Copyright (c) 2000-2010, Ben Weiner (ben@readingtype.org.uk), with Reserved Font Name Geo. Geo-Oblique.ttf: Copyright (c) 2000-2010, Ben Weiner (ben@readingtype | @fontsource/geo@5.3.0 |
| Germania One | OFL-1.1 | Copyright (c) 2011 by John Vargas Beltran (john.vargasbeltran@gmail.com), with Reserved Font Name "Germania One" | @fontsource/germania-one@5.3.0 |
| Gloria Hallelujah | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/gloria-hallelujah@5.3.0 |
| Gluten | OFL-1.1 | Copyright 2020 The Gluten Project Authors (https://github.com/Etcetera-Type-Co/Gluten) | @fontsource-variable/gluten@5.3.0 |
| Gochi Hand | OFL-1.1 | Copyright (c) 2011, HT Fonts (www.htfonts.com info@htfonts.com), with Reserved Font Names "Gochi" and "Gochi Hand" | @fontsource/gochi-hand@5.3.0 |
| Goldman | OFL-1.1 | Copyright 2018 The Goldman Project Authors (https://github.com/magictype/goldman) Goldman-Bold.ttf: Copyright 2018 The Goldman Project Authors (https://github.c | @fontsource/goldman@5.3.0 |
| Google Sans Code | OFL-1.1 | Copyright 2025 The Google Sans Code Project Authors (github.com/googlefonts/googlesans-code) GoogleSansCode-Italic[MONO,wght].ttf: Copyright 2025 The Google San | @fontsource-variable/google-sans-code@5.3.2 |
| Google Sans Flex | OFL-1.1 | Copyright 2015 Google LLC. All Rights Reserved. | @fontsource-variable/google-sans-flex@5.3.2 |
| Graduate | OFL-1.1 | Copyright (c) 2012, Eduardo Tunni (http://www.tipo.net.ar edu@tipo.net.ar), with Reserved Font Name "Graduate" | @fontsource/graduate@5.3.0 |
| Grand Hotel | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Grand Hotel" | @fontsource/grand-hotel@5.3.0 |
| Grandstander | OFL-1.1 | Copyright 2020 The Grandstander Project Authors (https://github.com/Etcetera-Type-Co/Grandstander) Grandstander-Italic[wght].ttf: Copyright 2020 The Grandstande | @fontsource-variable/grandstander@5.3.0 |
| Gravitas One | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co (www.sorkintype.com eben@eyebytes.com) with Reserved Font Name "Gravitas". This Font Software is licensed under the SIL Open  | @fontsource/gravitas-one@5.3.0 |
| Great Vibes | OFL-1.1 | Copyright 2010 The Great Vibes Pro Project Authors (https://github.com/googlefonts/great-vibes) | @fontsource/great-vibes@5.3.0 |
| Grenze Gotisch | OFL-1.1 | Copyright 2020 The Grenze Gotisch Project Authors (https://github.com/Omnibus-Type/Grenze-Gotisch) | @fontsource-variable/grenze-gotisch@5.3.0 |
| Hachi Maru Pop | OFL-1.1 | Copyright 2020 The Hachi Maru Pop Project Authors (https://github.com/noriokanisawa/HachiMaruPop) | @fontsource/hachi-maru-pop@5.3.0 |
| Hammersmith One | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co. (www.sorkintype.com eben@eyebytes.com) with Reserved Font Name "Hammersmith One". This Font Software is licensed under the S | @fontsource/hammersmith-one@5.3.0 |
| Handlee | OFL-1.1 | Copyright (c) 2011, Admix Designs (http://www.admixdesigns.com joe@admixdesigns.com) with Reserved Font Name Handlee. | @fontsource/handlee@5.3.0 |
| Happy Monkey | OFL-1.1 | Copyright (c) 2011 by Brenda Gallo (gbrenda1987@gmail.com), with Reserved Font Name "Happy Monkey". | @fontsource/happy-monkey@5.3.0 |
| Heebo | OFL-1.1 | Copyright 2014 The Heebo Project Authors (https://github.com/OdedEzer/heebo) | @fontsource-variable/heebo@5.3.0 |
| Herr Von Muellerhoff | OFL-1.1 | Copyright (c) 2004 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Herr Von Mullerhoff" | @fontsource/herr-von-muellerhoff@5.3.0 |
| Hi Melody | OFL-1.1 | Copyright (c) YoonDesign Inc. All Rights Reserved. | @fontsource/hi-melody@5.3.0 |
| Homemade Apple | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc. All rights reserved. | @fontsource/homemade-apple@5.3.0 |
| Honk | OFL-1.1 | Copyright 2023 The Honk Project Authors (https://github.com/EkType/Honk) | @fontsource/honk@5.3.0 |
| Hurricane | OFL-1.1 | Copyright 2016-2021 The Hurricane Project Authors (https://github.com/googlefonts/hurricane) | @fontsource/hurricane@5.3.0 |
| IBM Plex Mono | OFL-1.1 | Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-ThinItalic.ttf: Copyright 2017 IBM Corp. All rights reserved. IBMPlexMono-ExtraLight.ttf: Copyright 20 | @fontsource/ibm-plex-mono@5.3.0 |
| IBM Plex Sans | OFL-1.1 | Copyright 2019 IBM Corp. All rights reserved. IBMPlexSans-Italic[wdth,wght].ttf: Copyright 2019 IBM Corp. All rights reserved. | @fontsource-variable/ibm-plex-sans@5.3.0 |
| IM Fell English | OFL-1.1 | Google Inc. | @fontsource/im-fell-english@5.3.0 |
| Inconsolata | OFL-1.1 | Copyright 2006 The Inconsolata Project Authors (https://github.com/cyrealtype/Inconsolata) | @fontsource-variable/inconsolata@5.3.0 |
| Indie Flower | OFL-1.1 | Copyright 2010 The Indie Flower Authors (kimberlygeswein.com) | @fontsource/indie-flower@5.3.0 |
| Instrument Sans | OFL-1.1 | Copyright 2022 The Instrument Sans Project Authors (https://github.com/Instrument/instrument-sans) InstrumentSans-Italic[wdth,wght].ttf: Copyright 2022 The Inst | @fontsource-variable/instrument-sans@5.3.0 |
| Instrument Serif | OFL-1.1 | Copyright 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif) InstrumentSerif-Italic.ttf: Copyright 2022 The Instrument S | @fontsource/instrument-serif@5.3.0 |
| Inter | OFL-1.1 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) Inter-Italic[opsz,wght].ttf: Copyright 2016 The Inter Project Authors (https://github.c | @fontsource-variable/inter@5.3.0 |
| Inter Tight | OFL-1.1 | Copyright 2022 The Inter Project Authors (https://github.com/rsms/inter-tight) InterTight-Italic[wght].ttf: Copyright 2022 The Inter Project Authors (https://gi | @fontsource-variable/inter-tight@5.3.0 |
| Irish Grover | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved. | @fontsource/irish-grover@5.3.0 |
| Italianno | OFL-1.1 | Copyright 2009 The Italianno Project Authors (https://github.com/googlefonts/italianno) | @fontsource/italianno@5.3.0 |
| Itim | OFL-1.1 | Copyright (c) 2015, Cadson Demak (info@cadsondemak.com), Copyright (c) 2014, Pablo Impallari (www.impallari.com/impallari@gmail.com) | @fontsource/itim@5.3.0 |
| Jacquard 24 | OFL-1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jacquard) | @fontsource/jacquard-24@5.3.0 |
| Jacquarda Bastarda 9 | OFL-1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jacquarda-bastarda) | @fontsource/jacquarda-bastarda-9@5.3.0 |
| Jersey 10 | OFL-1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey) | @fontsource/jersey-10@5.3.0 |
| Jersey 25 | OFL-1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey) | @fontsource/jersey-25@5.3.0 |
| JetBrains Mono | OFL-1.1 | Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono) JetBrainsMono-Italic[wght].ttf: Copyright 2020 The JetBrains Mono | @fontsource-variable/jetbrains-mono@5.3.0 |
| Josefin Sans | OFL-1.1 | Copyright 2010 The Josefin Sans Project Authors (https://github.com/ThomasJockin/JosefinSansFont-master), with Reserved Font Name "Josefin Sans". JosefinSans-It | @fontsource-variable/josefin-sans@5.3.0 |
| Jost | OFL-1.1 | Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type/Jost) Jost-Italic[wght].ttf: Copyright 2020 The Jost Project Authors (https://gi | @fontsource-variable/jost@5.3.0 |
| Jura | OFL-1.1 | Copyright 2019 The Jura Project Authors (https://github.com/ossobuffo/jura) | @fontsource-variable/jura@5.3.0 |
| Just Another Hand | Apache-2.0 | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/just-another-hand@5.3.0 |
| Kablammo | OFL-1.1 | Copyright 2023 The Kablammo Project Authors (https://github.com/Vectro-Type-Foundry/kablammo) | @fontsource/kablammo@5.3.0 |
| Kalam | OFL-1.1 | Copyright (c) 2014 Indian Type Foundry (info@indiantypefoundry.com) Kalam-Regular.ttf: Copyright (c) 2014 Indian Type Foundry (info@indiantypefoundry.com) Kalam | @fontsource/kalam@5.3.0 |
| Kanit | OFL-1.1 | Copyright 2020 The Kanit Project Authors (https://github.com/cadsondemak/kanit) Kanit-ThinItalic.ttf: Copyright 2020 The Kanit Project Authors (https://github.c | @fontsource/kanit@5.3.0 |
| Karla | OFL-1.1 | Copyright 2019 The Karla Project Authors (https://github.com/googlefonts/karla) Karla-Italic[wght].ttf: Copyright 2019 The Karla Project Authors (https://github | @fontsource-variable/karla@5.3.0 |
| Kaushan Script | OFL-1.1 | Copyright (c) 2011, Pablo Impallari (www.impallari.com/impallari@gmail.com), Copyright (c) 2011, Igino Marini. (www.ikern.com/mail@iginomarini.com), with Reserv | @fontsource/kaushan-script@5.3.0 |
| Kelly Slab | OFL-1.1 | Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com>, with Reserved Font Names "Kelly", "Kelly Slab". | @fontsource/kelly-slab@5.3.0 |
| Klee One | OFL-1.1 | Copyright 2020 The Klee Project Authors (https://github.com/fontworks-fonts/Klee) KleeOne-SemiBold.ttf: Copyright 2020 The Klee Project Authors (https://github. | @fontsource/klee-one@5.3.1 |
| Knewave | OFL-1.1 | Copyright (c) 2011 by Tyler Finck. All rights reserved. | @fontsource/knewave@5.3.0 |
| Koulen | OFL-1.1 | Copyright 2019 The Koulen Project Authors (https://github.com/danhhong/Koulen) | @fontsource/koulen@5.3.0 |
| Kristi | OFL-1.1 | Copyright (c) 2010, Birgit Pulk (birgitpulk@gmail.com). All rights reserved. Licenced under SIL OFL v1.1 | @fontsource/kristi@5.3.0 |
| La Belle Aurore | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/la-belle-aurore@5.3.0 |
| Lalezar | OFL-1.1 | Copyright 2015 The Lalezar Project Authors (https://github.com/BornaIz/Lalezar) | @fontsource/lalezar@5.3.0 |
| Lato | OFL-1.1 | Copyright (c) 2010-2011 by tyPoland Lukasz Dziedzic (team@latofonts.com) with Reserved Font Name "Lato". Licensed under the SIL Open Font License, Version 1.1.  | @fontsource/lato@5.3.0 |
| League Gothic | OFL-1.1 | Copyright 2020 The League Gothic Project Authors (https://github.com/theleagueof/league-gothic) | @fontsource-variable/league-gothic@5.3.0 |
| Leckerli One | OFL-1.1 | Copyright (c) 2011 Gesine Todt (www.gesine-todt.de hallo@gesine-todt.de), with Reserved Font Names "Leckerli" | @fontsource/leckerli-one@5.3.0 |
| Lemonada | OFL-1.1 | Copyright 2011 The Lemonada Project Authors (https://github.com/Gue3bara/Lemonada) | @fontsource-variable/lemonada@5.3.0 |
| Lexend | OFL-1.1 | Copyright 2019 The Lexend Project Authors (https://github.com/googlefonts/lexend) | @fontsource-variable/lexend@5.3.0 |
| Libre Barcode 39 | OFL-1.1 | Copyright 2017-2020 The Libre Barcode Project Authors (https://github.com/graphicore/librebarcode) | @fontsource/libre-barcode-39@5.3.0 |
| Libre Baskerville | OFL-1.1 | Copyright 2012 The Libre Baskerville Project Authors (https://github.com/impallari/Libre-Baskerville) LibreBaskerville-Italic[wght].ttf: Copyright 2012 The Libr | @fontsource-variable/libre-baskerville@5.3.0 |
| Libre Franklin | OFL-1.1 | Copyright 2020 The Libre Franklin Project Authors (https://github.com/googlefonts/Libre-Franklin) LibreFranklin-Italic[wght].ttf: Copyright 2020 The Libre Frank | @fontsource-variable/libre-franklin@5.3.0 |
| Lilita One | OFL-1.1 | Copyright (c) 2011 Juan Montoreano (juan@remolacha.biz), with Reserved Font Names "Lilita One" | @fontsource/lilita-one@5.3.0 |
| Limelight | OFL-1.1 | Copyright (c) 2010 by Sorkin Type Co (eben@eyebytes.com) with Reserved Font Name Limelight. This Font Software is licensed under the SIL Open Font License, Vers | @fontsource/limelight@5.3.0 |
| Lobster | OFL-1.1 | Copyright 2010 The Lobster Project Authors (https://github.com/impallari/The-Lobster-Font), with Reserved Font Name "Lobster". | @fontsource/lobster@5.3.0 |
| Londrina Solid | OFL-1.1 | Copyright 2011 The Londrina Solid Authors (https://github.com/marcelommp/Londrina-Typeface), with Reserved Font Name "Londrina Solid" LondrinaSolid-Light.ttf: C | @fontsource/londrina-solid@5.3.0 |
| Lora | OFL-1.1 | Copyright 2011 The Lora Project Authors (https://github.com/cyrealtype/Lora-Cyrillic), with Reserved Font Name "Lora". Lora-Italic[wght].ttf: Copyright 2011 The | @fontsource-variable/lora@5.3.0 |
| Love Ya Like A Sister | OFL-1.1 | Copyright (c) 2011 by Kimberly Geswein (kimberlygeswein@gmail.com). All rights reserved. | @fontsource/love-ya-like-a-sister@5.3.0 |
| Luckiest Guy | Apache-2.0 | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/luckiest-guy@5.3.0 |
| Ma Shan Zheng | OFL-1.1 | Copyright 2018 The MaShanZheng Project Authors (https://github.com/googlefonts/mashanzheng) | @fontsource/ma-shan-zheng@5.3.1 |
| Macondo | OFL-1.1 | Copyright (c) 1997 - 2011, John Vargas Beltran. (www.johnvargasbeltran.com/john.vargasbeltran@gmail.com), with Reserved Font Name "Macondo" | @fontsource/macondo@5.3.0 |
| Major Mono Display | OFL-1.1 | Copyright 2018 The Major Mono Project Authors (https://github.com/googlefonts/majormono) | @fontsource/major-mono-display@5.3.0 |
| Mali | OFL-1.1 | Copyright 2018 The Mali Project Authors (https://github.com/cadsondemak/Mali) Mali-ExtraLightItalic.ttf: Copyright 2018 The Mali Project Authors (https://github | @fontsource/mali@5.3.0 |
| Manrope | OFL-1.1 | Copyright 2019 The Manrope Project Authors (https://github.com/sharanda/manrope) | @fontsource-variable/manrope@5.3.0 |
| Mansalva | OFL-1.1 | Copyright 2022 The Mansalva Project Authors (https://github.com/carolinashort/mansalva) | @fontsource/mansalva@5.3.0 |
| Marck Script | OFL-1.1 | Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com>, Marck Fogel, with Reserved Font Names "Marck Script". | @fontsource/marck-script@5.3.0 |
| Martian Mono | OFL-1.1 | Copyright 2020 The Martian Mono Project Authors (https://github.com/evilmartians/mono) | @fontsource-variable/martian-mono@5.3.0 |
| McLaren | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "McLaren" | @fontsource/mclaren@5.3.0 |
| Meddon | OFL-1.1 | Copyright (c) 2011 by Vernon Adams (vern@newtypography.co.uk) with Reserved Font Name 'Meddon'. All rights reserved. | @fontsource/meddon@5.3.0 |
| MedievalSharp | OFL-1.1 | Copyright (c) 2011, Wojciech 'wmk69' Kalinowski (wmk69@o2.pl) | @fontsource/medievalsharp@5.3.0 |
| Megrim | OFL-1.1 | Copyright (c) 2010, 2011 by Daniel Johnson. Released under the terms of the SIL Open Font License. | @fontsource/megrim@5.3.0 |
| Meow Script | OFL-1.1 | Copyright 2017 The Meow Script Project Authors (https://github.com/googlefonts/meow-script) | @fontsource/meow-script@5.3.0 |
| Merienda | OFL-1.1 | Copyright 2017 The Merienda Project Authors (https://github.com/etunni/merienda) | @fontsource-variable/merienda@5.3.0 |
| Merriweather | OFL-1.1 | Copyright 2024 The Merriweather Project Authors (https://github.com/EbenSorkin/Merriweather4) with Reserved Font Name "Merriweather". Merriweather-Italic[opsz,w | @fontsource-variable/merriweather@5.3.0 |
| Merriweather Sans | OFL-1.1 | Copyright 2019 The Merriweather Project Authors (https://github.com/SorkinType/Merriweather-Sans) MerriweatherSans-Italic[wght].ttf: Copyright 2019 The Merriwea | @fontsource-variable/merriweather-sans@5.3.0 |
| Metal Mania | OFL-1.1 | Copyright (c) 2012 by Open Window (dathanboardman@gmail.com) with Reseved Font Name "Metal Mania" | @fontsource/metal-mania@5.3.0 |
| Metamorphous | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co (www.sorkintype.com eben@eyebytes.com) with Reserved Font Name "Metamorphous". | @fontsource/metamorphous@5.3.0 |
| Micro 5 | OFL-1.1 | Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-micro) | @fontsource/micro-5@5.3.0 |
| Moirai One | OFL-1.1 | Copyright 2022 The Moirai Project Authors (https://github.com/JAMO-TYPEFACE/Moirai) | @fontsource/moirai-one@5.3.0 |
| Monoton | OFL-1.1 | Copyright (c) 2011, Vernon Adams (vern@newtypography.co.uk) with Reserved Font Name 'Monoton'. All rights reserved. | @fontsource/monoton@5.3.0 |
| Monsieur La Doulaise | OFL-1.1 | Copyright (c) 2006 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "MonsieurLaDoulaise" | @fontsource/monsieur-la-doulaise@5.3.0 |
| MonteCarlo | OFL-1.1 | Copyright 2011 The MonteCarlo Project Authors (https://github.com/googlefonts/monte-carlo) | @fontsource/montecarlo@5.3.0 |
| Montserrat | OFL-1.1 | Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat) Montserrat-Italic[wght].ttf: Copyright 2011 The Montserrat Project Auth | @fontsource-variable/montserrat@5.3.0 |
| Mountains of Christmas | Apache-2.0 | Copyright (c) 2010 2011, Font Diner, Inc DBA Tart Workshop (diner@fontdiner.com) with Reserved Font Name "Mountains of Christmas" MountainsofChristmas-Bold.ttf: | @fontsource/mountains-of-christmas@5.3.0 |
| Mr Dafoe | OFL-1.1 | Copyright (c) 2004 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Mr Dafoe" | @fontsource/mr-dafoe@5.3.0 |
| Mrs Saint Delafield | OFL-1.1 | Copyright (c) 2004 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Mrs Saint Delafield" | @fontsource/mrs-saint-delafield@5.3.0 |
| Ms Madi | OFL-1.1 | Copyright 2018 The Ms Madi Project Authors (https://github.com/googlefonts/ms-madi) | @fontsource/ms-madi@5.3.0 |
| Mulish | OFL-1.1 | Copyright 2016 The Mulish Project Authors (https://github.com/googlefonts/mulish) Mulish-Italic[wght].ttf: Copyright 2016 The Mulish Project Authors (https://gi | @fontsource-variable/mulish@5.3.0 |
| MuseoModerno | OFL-1.1 | Copyright 2020 The MuseoModerno Project Authors (https://github.com/Omnibus-Type/MuseoModerno) MuseoModerno-Italic[wght].ttf: Copyright 2020 The MuseoModerno Pr | @fontsource-variable/museomoderno@5.3.0 |
| Nabla | OFL-1.1 | Copyright 2022 The Nabla Project Authors (https://github.com/justvanrossum/nabla) | @fontsource/nabla@5.3.0 |
| Nanum Brush Script | OFL-1.1 | Copyright © 2010 NHN Corporation. All rights reserved. Font designed by Sandoll Communications Inc. | @fontsource/nanum-brush-script@5.3.0 |
| Nanum Gothic Coding | OFL-1.1 | Copyright © 2009 NHN Corporation. All rights reserved. Font designed by Sandoll Communications Inc. NanumGothicCoding-Bold.ttf: Copyright © 2009 NHN Corporation | @fontsource/nanum-gothic-coding@5.3.0 |
| Nanum Pen Script | OFL-1.1 | Copyright © 2010 NHN Corporation. All rights reserved. Font designed by Sandoll Communications Inc. | @fontsource/nanum-pen-script@5.3.0 |
| Neucha | OFL-1.1 | Copyright (c) 2005-2010 by Jovanny Lemonad (lemonad@jovanny.ru). All rights reserved. | @fontsource/neucha@5.3.0 |
| New Rocker | OFL-1.1 | Copyright (c) 2012, Pablo Impallari (www.impallari.com/impallari@gmail.com), Copyright (c) 2012, Brenda Gallo (gbrenda1987@gmail.com), Copyright (c) 2012, Rodri | @fontsource/new-rocker@5.3.0 |
| Niconne | OFL-1.1 | Copyright (c) 2011 by vernon adams (vern@newtypography.co.uk), with Reserved Font Name Niconne. | @fontsource/niconne@5.3.0 |
| Nixie One | OFL-1.1 | Copyright (c) 2011, Jovanny Lemonad (lemonad@jovanny.ru), with Reserved Font Name "Nixie" | @fontsource/nixie-one@5.3.0 |
| Norican | OFL-1.1 | Copyright 2011 The Norican Project Authors (https://github.com/googlefonts/NoricanFont) | @fontsource/norican@5.3.0 |
| Nothing You Could Do | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com). This Font Software is licensed under the SIL Open Font License, Version 1. | @fontsource/nothing-you-could-do@5.3.0 |
| Noto Sans | OFL-1.1 | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic) NotoSans-Italic[wdth,wght].ttf: Copyright 2022 The Noto Project Auth | @fontsource-variable/noto-sans@5.3.0 |
| Noto Sans JP | OFL-1.1 | Google Inc. | @fontsource-variable/noto-sans-jp@5.3.1 |
| Noto Sans KR | OFL-1.1 | Google Inc. | @fontsource-variable/noto-sans-kr@5.3.1 |
| Noto Sans SC | OFL-1.1 | Google Inc. | @fontsource-variable/noto-sans-sc@5.3.1 |
| Noto Sans TC | OFL-1.1 | Google Inc. | @fontsource-variable/noto-sans-tc@5.3.1 |
| Noto Serif | OFL-1.1 | Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic) NotoSerif-Italic[wdth,wght].ttf: Copyright 2022 The Noto Project Aut | @fontsource-variable/noto-serif@5.3.0 |
| Noto Serif JP | OFL-1.1 | Google Inc. | @fontsource-variable/noto-serif-jp@5.3.1 |
| Nova Square | OFL-1.1 | Copyright (c) 2011, wmk69 (wmk69@o2.pl) with Reserved Font Names 'NovaSquare' and 'Nova Square'. This Font Software is licensed under the SIL Open Font License, | @fontsource/nova-square@5.3.0 |
| Nunito | OFL-1.1 | Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito) Nunito-Italic[wght].ttf: Copyright 2014 The Nunito Project Authors (https://gi | @fontsource-variable/nunito@5.3.0 |
| Nunito Sans | OFL-1.1 | Copyright 2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans) NunitoSans-Italic[YTLC,opsz,wdth,wght].ttf: Copyright 2016 The Nunito  | @fontsource-variable/nunito-sans@5.3.0 |
| Oleo Script | OFL-1.1 | Copyright (c) 2012, Soytutype (contact@soytutype.com.ar/soytutype@gmail.com), with reserved fontname 'Oleo' OleoScript-Bold.ttf: Copyright (c) 2012, Soytutype ( | @fontsource/oleo-script@5.3.0 |
| Oooh Baby | OFL-1.1 | Copyright 2004-2021 The Oooh Baby Project Authors (https://github.com/googlefonts/oooh-baby) | @fontsource/oooh-baby@5.3.0 |
| Open Sans | OFL-1.1 | Copyright 2020 The Open Sans Project Authors (https://github.com/googlefonts/opensans) OpenSans-Italic[wdth,wght].ttf: Copyright 2020 The Open Sans Project Auth | @fontsource-variable/open-sans@5.3.0 |
| Orbitron | OFL-1.1 | Copyright 2018 The Orbitron Project Authors (https://github.com/theleagueof/orbitron) | @fontsource-variable/orbitron@5.3.0 |
| Oswald | OFL-1.1 | Copyright 2016 The Oswald Project Authors (https://github.com/googlefonts/OswaldFont) | @fontsource-variable/oswald@5.3.0 |
| Outfit | OFL-1.1 | Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts) | @fontsource-variable/outfit@5.3.0 |
| Over the Rainbow | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/over-the-rainbow@5.3.0 |
| Overlock | OFL-1.1 | Copyright (c) 2011, Dario Manuel Muhafara (http://www.tipo.net.ar), with Reserved Font Name "Overlock". Overlock-Italic.ttf: Copyright (c) 2011, Dario Manuel Mu | @fontsource/overlock@5.3.0 |
| Oxanium | OFL-1.1 | Copyright 2019 The Oxanium Project Authors (https://github.com/sevmeyer/oxanium) | @fontsource-variable/oxanium@5.3.0 |
| Pacifico | OFL-1.1 | Copyright 2018 The Pacifico Project Authors (https://github.com/googlefonts/Pacifico) | @fontsource/pacifico@5.3.0 |
| Pangolin | OFL-1.1 | Copyright 2016 The Pangolin Project Authors (https://github.com/googlefonts/pangolin) | @fontsource/pangolin@5.3.0 |
| Parisienne | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Parisienne" | @fontsource/parisienne@5.3.0 |
| Passion One | OFL-1.1 | Copyright (c) 2011 Fontstage (info@fontstage.com), with Reserved Font Name "Passion" PassionOne-Bold.ttf: Copyright (c) 2011 Fontstage (info@fontstage.com), wit | @fontsource/passion-one@5.3.0 |
| Patrick Hand | OFL-1.1 | Copyright (c) 2010-2012 Patrick Wagesreiter (mail@patrickwagesreiter.at) | @fontsource/patrick-hand@5.3.0 |
| Patua One | OFL-1.1 | Copyright (c) 2011 by LatinoType Limitada (info@latinotype.com), with Reserved Font Names "Patua" and "Patua One" | @fontsource/patua-one@5.3.0 |
| Permanent Marker | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc. All rights reserved. | @fontsource/permanent-marker@5.3.0 |
| Petit Formal Script | OFL-1.1 | Copyright (c) 2011, Pablo Impallari (www.impallari.com/impallari@gmail.com), Copyright (c) 2011, Brenda Gallo. (gbrenda1987@gmail.com), Copyright (c) 2011, Rodr | @fontsource/petit-formal-script@5.3.0 |
| Pinyon Script | OFL-1.1 | Copyright 2022 The PinyonScript Project Authors (https://github.com/SorkinType/Pinyon) | @fontsource/pinyon-script@5.3.0 |
| Pirata One | OFL-1.1 | Copyright (c) 2012, Rodrigo Fuenzalida (hello@rfuenzalida.com), Nicolas Massi (www.taip.com.ar / abc.taip.com.ar / nmassi@gmail.com), with Reserved Font Name 'P | @fontsource/pirata-one@5.3.0 |
| Pixelify Sans | OFL-1.1 | Copyright 2021 The Pixelify Sans Project Authors (https://github.com/eifetx/Pixelify-Sans) | @fontsource-variable/pixelify-sans@5.3.0 |
| Playball | OFL-1.1 | Copyright 2011 The Playball Project Authors (https://github.com/googlefonts/play-ball) | @fontsource/playball@5.3.0 |
| Playfair Display | OFL-1.1 | Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display". PlayfairDispl | @fontsource-variable/playfair-display@5.3.0 |
| Playpen Sans | OFL-1.1 | Copyright 2023 The Playpen Sans Project Authors (https://github.com/TypeTogether/Playpen-Sans) | @fontsource-variable/playpen-sans@5.3.0 |
| Plus Jakarta Sans | OFL-1.1 | Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans) PlusJakartaSans-Italic[wght].ttf: Copyright 2020 The Plus Jak | @fontsource-variable/plus-jakarta-sans@5.3.0 |
| Poetsen One | OFL-1.1 | Copyright (c) 2012, Pablo Impallari (www.impallari.com/impallari@gmail.com) and Rodrigo Fuenzalida (www.rfuenzalida.com), with Reserved Font Name Poetsen. | @fontsource/poetsen-one@5.3.0 |
| Poiret One | OFL-1.1 | Copyright 2011 The Poiret One Project Authors (https://github.com/alexeiva/poiretone) | @fontsource/poiret-one@5.3.0 |
| Poller One | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co (www.sorkintype.com eben@eyebytes.com) with Reserved Font Names "Poller" and "Poller One". | @fontsource/poller-one@5.3.0 |
| Pompiere | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co (www.sorkintype.com eben@eyebytes.com) with Reserved Font Name "Pompiere". | @fontsource/pompiere@5.3.0 |
| Poppins | OFL-1.1 | Copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins) Poppins-ThinItalic.ttf: Copyright 2020 The Poppins Project Authors (https://gi | @fontsource/poppins@5.3.0 |
| Potta One | OFL-1.1 | Copyright 2020 The Potta Project Authors (https://github.com/go108go/Potta), all rights reserved. | @fontsource/potta-one@5.3.0 |
| Press Start 2P | OFL-1.1 | Copyright 2012 The Press Start 2P Project Authors (cody@zone38.net), with Reserved Font Name "Press Start 2P" | @fontsource/press-start-2p@5.3.0 |
| Prompt | OFL-1.1 | Copyright (c) 2015, Cadson Demak (info@cadsondemak.com) Prompt-ThinItalic.ttf: Copyright (c) 2015, Cadson Demak (info@cadsondemak.com) Prompt-ExtraLight.ttf: Co | @fontsource/prompt@5.3.0 |
| PT Mono | OFL-1.1 | Copyright © 2010 ParaType Inc., ParaType Ltd. All rights reserved. | @fontsource/pt-mono@5.3.0 |
| PT Sans | OFL-1.1 | Copyright © 2009 ParaType Ltd. All rights reserved. PT_Sans-Web-Italic.ttf: Copyright © 2009 ParaType Ltd. All rights reserved. PT_Sans-Web-Bold.ttf: Copyright  | @fontsource/pt-sans@5.3.0 |
| PT Serif | OFL-1.1 | Copyright © 2010 ParaType Ltd. All rights reserved. PT_Serif-Web-Italic.ttf: Copyright © 2010 ParaType Ltd. All rights reserved. PT_Serif-Web-Bold.ttf: Copyrigh | @fontsource/pt-serif@5.3.0 |
| Public Sans | OFL-1.1 | Copyright 2015 The Public Sans Project Authors (https://github.com/uswds/public-sans) PublicSans-Italic[wght].ttf: Copyright 2015 The Public Sans Project Author | @fontsource-variable/public-sans@5.3.0 |
| Quicksand | OFL-1.1 | Copyright 2019 The Quicksand Project Authors (https://github.com/andrew-paglinawan/QuicksandFamily.git), with Reserved Font Name "Quicksand" | @fontsource-variable/quicksand@5.3.0 |
| Quintessential | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name 'Quintessential' | @fontsource/quintessential@5.3.0 |
| Qwitcher Grypen | OFL-1.1 | Copyright 2007-2021 The Qwitcher Grypen Project Authors (https://github.com/googlefonts/qwitcher-grypen) QwitcherGrypen-Bold.ttf: Copyright 2007-2021 The Qwitch | @fontsource/qwitcher-grypen@5.3.0 |
| Racing Sans One | OFL-1.1 | Copyright (c) 2012, Pablo Impallari (www.impallari.com/impallari@gmail.com) and Rodrigo Fuenzalida (www.rfuenzalida.com), with Reserved Font Name Racing Sans. | @fontsource/racing-sans-one@5.3.0 |
| Rakkas | OFL-1.1 | Copyright 2017 The Rakkas Project Authors (https://github.com/zeynepakay/Rakkas) | @fontsource/rakkas@5.3.0 |
| Raleway | OFL-1.1 | Copyright 2010 The Raleway Project Authors (impallari@gmail.com), with Reserved Font Name "Raleway". Raleway-Italic[wght].ttf: Copyright 2010 The Raleway Projec | @fontsource-variable/raleway@5.3.0 |
| Rammetto One | OFL-1.1 | Copyright 2011 The Rammetto Project Authors (https://github.com/googlefonts/RammettoFont), with Reserved Font Name Rammetto. | @fontsource/rammetto-one@5.3.0 |
| Rampart One | OFL-1.1 | Copyright 2020 The Rampart Project Authors (https://github.com/fontworks-fonts/Rampart/) | @fontsource/rampart-one@5.3.1 |
| Rancho | Apache-2.0 | Copyright (c) 2011 by Font Diner, Inc. All rights reserved. | @fontsource/rancho@5.3.0 |
| Red Rose | OFL-1.1 | Copyright 2018 The Red Rose Project Authors (https://github.com/magictype/redrose) | @fontsource-variable/red-rose@5.3.0 |
| Reenie Beanie | OFL-1.1 | Copyright (c) 2010 Typeco (james@typeco.com). All rights reserved. | @fontsource/reenie-beanie@5.3.0 |
| Righteous | OFL-1.1 | Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Righteous" | @fontsource/righteous@5.3.0 |
| Roboto | OFL-1.1 | Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic) Roboto-Italic[wdth,wght].ttf: Copyright 2011 The Roboto Project Author | @fontsource-variable/roboto@5.3.0 |
| Roboto Condensed | OFL-1.1 | Copyright 2011 Google Inc. All Rights Reserved. RobotoCondensed-Italic[wght].ttf: Copyright 2011 Google Inc. All Rights Reserved. | @fontsource-variable/roboto-condensed@5.3.0 |
| Roboto Mono | OFL-1.1 | Copyright 2015 The Roboto Mono Project Authors (https://github.com/googlefonts/robotomono) RobotoMono-Italic[wght].ttf: Copyright 2015 The Roboto Mono Project A | @fontsource-variable/roboto-mono@5.3.0 |
| Roboto Slab | Apache-2.0 | Copyright 2018 The Roboto Slab Project Authors (https://github.com/googlefonts/robotoslab) | @fontsource-variable/roboto-slab@5.3.0 |
| Rochester | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html | @fontsource/rochester@5.3.0 |
| Rock Salt | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved. | @fontsource/rock-salt@5.3.0 |
| Rouge Script | OFL-1.1 | Copyright (c) 2011 Typesenses (typesenses@live.com.ar), with Reserved Font Name "Rouge Script" | @fontsource/rouge-script@5.3.0 |
| Rowdies | OFL-1.1 | Copyright 2018 The Rowdies Project Authors (https://github.com/magictype/rowdies) Rowdies-Regular.ttf: Copyright 2018 The Rowdies Project Authors (https://githu | @fontsource/rowdies@5.3.0 |
| Rubik | OFL-1.1 | Copyright 2015 The Rubik Project Authors (https://github.com/googlefonts/rubik) Rubik-Italic[wght].ttf: Copyright 2015 The Rubik Project Authors (https://github | @fontsource-variable/rubik@5.3.0 |
| Rubik 80s Fade | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-80s-fade@5.3.0 |
| Rubik Beastly | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-beastly@5.3.0 |
| Rubik Burned | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-burned@5.3.0 |
| Rubik Distressed | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-distressed@5.3.0 |
| Rubik Doodle Shadow | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-doodle-shadow@5.3.0 |
| Rubik Glitch | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-glitch@5.3.0 |
| Rubik Iso | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-iso@5.3.0 |
| Rubik Maze | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-maze@5.3.0 |
| Rubik Microbe | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-microbe@5.3.0 |
| Rubik Moonrocks | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-moonrocks@5.3.0 |
| Rubik Puddles | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-puddles@5.3.0 |
| Rubik Spray Paint | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-spray-paint@5.3.0 |
| Rubik Vinyl | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-vinyl@5.3.0 |
| Rubik Wet Paint | OFL-1.1 | Copyright 2020 The Rubik Filtered Project Authors (https://github.com/NaN-xyz/Rubik-Filtered) | @fontsource/rubik-wet-paint@5.3.0 |
| Rye | OFL-1.1 | Copyright (c) 2012, Sorkin Type Co (eben@eyebytes.com) with Reserved Font Name 'Rye' | @fontsource/rye@5.3.0 |
| Sacramento | OFL-1.1 | Copyright (c) 2012 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name 'Sacramento' | @fontsource/sacramento@5.3.0 |
| Saira | OFL-1.1 | Copyright 2020 The Saira Project Authors (https://github.com/Omnibus-Type/Saira) Saira-Italic[wdth,wght].ttf: Copyright 2020 The Saira Project Authors (https:// | @fontsource-variable/saira@5.3.0 |
| Saira Stencil One | OFL-1.1 | Copyright 2019 The Saira Stencil Project Authors (https://github.com/Omnibus-Type/Saira) | @fontsource/saira-stencil-one@5.3.0 |
| Sansita | OFL-1.1 | Copyright 2016 The Sansita Project Authors (omnibus.type@gmail.com) Sansita-Italic.ttf: Copyright 2016 The Sansita Project Authors (omnibus.type@gmail.com) Sans | @fontsource/sansita@5.3.0 |
| Satisfy | Apache-2.0 | Copyright (c) 2011 by Font Diner, Inc. All rights reserved. | @fontsource/satisfy@5.3.0 |
| Schibsted Grotesk | OFL-1.1 | Copyright 2023 The Schibsted-Grotesk Project Authors (https://github.com/schibsted/schibsted-grotesk) SchibstedGrotesk-Italic[wght].ttf: Copyright 2023 The Schi | @fontsource-variable/schibsted-grotesk@5.3.0 |
| Schoolbell | Apache-2.0 | Copyright (c) 2010 by Font Diner, Inc. All rights reserved. | @fontsource/schoolbell@5.3.0 |
| Seaweed Script | OFL-1.1 | Copyright (c) 2012 by Font Diner, Inc DBA Neapolitan (diner@fontdiner.com) with Reseved Font Name "Seaweed Script" | @fontsource/seaweed-script@5.3.0 |
| Sedgwick Ave | OFL-1.1 | Copyright 2017 The Sedgwick Ave Project Authors (https://github.com/googlefonts/sedgwickave) | @fontsource/sedgwick-ave@5.3.0 |
| Sedgwick Ave Display | OFL-1.1 | Copyright 2017 The Sedgwick Ave Project Authors (https://github.com/googlefonts/sedgwickave) | @fontsource/sedgwick-ave-display@5.3.0 |
| Shadows Into Light | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/shadows-into-light@5.3.0 |
| Shantell Sans | OFL-1.1 | Copyright 2022 The Shantell Sans Project Authors (https://github.com/arrowtype/shantell-sans) ShantellSans-Italic[BNCE,INFM,SPAC,wght].ttf: Copyright 2022 The S | @fontsource-variable/shantell-sans@5.3.0 |
| Share Tech | OFL-1.1 | Copyright 2012 The Share Tech Project Authors (post@carrois.com), with Reserved Font Name 'Share. | @fontsource/share-tech@5.3.0 |
| Share Tech Mono | OFL-1.1 | Copyright (c) 2012, Carrois Type Design, Ralph du Carrois (www.carrois.com post@carrois.com), with Reserved Font Name 'Share' | @fontsource/share-tech-mono@5.3.0 |
| Short Stack | OFL-1.1 | Copyright (c) 2011, Sorkin Type Co (www.sorkintype.com) with Reserved Font Names "Short Stack" and "Short Stack One". | @fontsource/short-stack@5.3.0 |
| Shrikhand | OFL-1.1 | Copyright (c) 2015 Jonny Pinhorn (jonpinhorn.typedesign@gmail.com) | @fontsource/shrikhand@5.3.0 |
| Sigmar One | OFL-1.1 | Copyright 2011 The Sigmar One Project Authors (contact@sansoxygen.com) | @fontsource/sigmar-one@5.3.0 |
| Silkscreen | OFL-1.1 | Copyright 2001 The Silkscreen Project Authors (https://github.com/googlefonts/silkscreen) Silkscreen-Bold.ttf: Copyright 2001 The Silkscreen Project Authors (ht | @fontsource/silkscreen@5.3.0 |
| Sirin Stencil | OFL-1.1 | Copyright (c) 2011, Cyreal (www.cyreal.org a@cyreal.org) with Reserved Font Name "Sirin" and "Sirin Stencil". This Font Software is licensed under the SIL Open  | @fontsource/sirin-stencil@5.3.0 |
| Six Caps | OFL-1.1 | Copyright (c) 2010 by vernon adams (vern@newtypography.co.uk) with Reserved Font Names 'Six Caps'. All rights reserved. | @fontsource/six-caps@5.3.0 |
| Sixtyfour | OFL-1.1 | Copyright 2021 The Sixtyfour Project Authors (https://github.com/jenskutilek/homecomputer-fonts) | @fontsource/sixtyfour@5.3.0 |
| Skranji | OFL-1.1 | Copyright (c) 2012 by Font Diner, Inc DBA Neapolitan (diner@fontdiner.com) with Reseved Font Name "Skranji" Skranji-Bold.ttf: Copyright (c) 2012 by Font Diner,  | @fontsource/skranji@5.3.0 |
| Smooch Sans | OFL-1.1 | Copyright 2016 The Smooch Sans Project Authors (https://github.com/googlefonts/smooch-sans) | @fontsource-variable/smooch-sans@5.3.0 |
| Sniglet | OFL-1.1 | Copyright (c) 2008, Haley Fiege (haley@kingdomofawesome.com), Copyright (c) 2012, Brenda Gallo (gbrenda1987@gmail.com) Copyright (c) 2013, Pablo Impallari (www. | @fontsource/sniglet@5.3.0 |
| Sofia | OFL-1.1 | Copyright (c) 2011 by LatinoType Limitada (info@latinotype.com), with Reserved Font Names "Sofia" | @fontsource/sofia@5.3.0 |
| Sora | OFL-1.1 | Copyright 2019 The Sora Project Authors (https://github.com/sora-xor/sora-font) | @fontsource-variable/sora@5.3.0 |
| Source Code Pro | OFL-1.1 | Google Inc. | @fontsource-variable/source-code-pro@5.3.1 |
| Source Sans 3 | OFL-1.1 | Google Inc. | @fontsource-variable/source-sans-3@5.3.1 |
| Space Grotesk | OFL-1.1 | Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk) | @fontsource-variable/space-grotesk@5.3.0 |
| Space Mono | OFL-1.1 | Copyright 2016 The Space Mono Project Authors (https://github.com/googlefonts/spacemono) SpaceMono-Italic.ttf: Copyright 2016 The Space Mono Project Authors (ht | @fontsource/space-mono@5.3.0 |
| Special Elite | Apache-2.0 | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/special-elite@5.3.0 |
| Squada One | OFL-1.1 | Copyright (c) 2011, Admix Designs (http://www.admixdesigns.com joe@admixdesigns.com) with Reserved Font Name Squada. | @fontsource/squada-one@5.3.0 |
| Square Peg | OFL-1.1 | Copyright 1995-2021 The Square Peg Project Authors (https://github.com/googlefonts/square-peg) | @fontsource/square-peg@5.3.0 |
| Sriracha | OFL-1.1 | Copyright (c) 2015, Cadson Demak (info@cadsondemak.com), Copyright (c) 2014, Pablo Impallari (www.impallari.com/impallari@gmail.com) | @fontsource/sriracha@5.3.0 |
| Staatliches | OFL-1.1 | Copyright 2018 The Staatliches Project Authors (https://github.com/googlefonts/staatliches) | @fontsource/staatliches@5.3.0 |
| Stardos Stencil | OFL-1.1 | Copyright (c) 2011, Vernon Adams (vern@newtypography.co.uk) with Reserved Font Names 'Stardos'. All rights reserved. StardosStencil-Bold.ttf: Copyright (c) 2011 | @fontsource/stardos-stencil@5.3.0 |
| Style Script | OFL-1.1 | Copyright 2013 The Style Script Project Authors (https://github.com/googlefonts/style-script) | @fontsource/style-script@5.3.0 |
| Syncopate | Apache-2.0 | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/syncopate@5.3.0 |
| Tangerine | OFL-1.1 | Copyright (c) 2010 by Toshi Omagari. All rights reserved. Tangerine-Bold.ttf: Copyright (c) 2010 by Toshi Omagari. All rights reserved. | @fontsource/tangerine@5.3.0 |
| Teko | OFL-1.1 | Copyright 2023 The Teko Project Authors (https://www.github.com/googlefonts/teko) | @fontsource-variable/teko@5.3.0 |
| Tektur | OFL-1.1 | Copyright 2023 The Tektur Project Authors (https://www.github.com/hyvyys/Tektur) | @fontsource-variable/tektur@5.3.0 |
| Texturina | OFL-1.1 | Copyright 2020 The Texturina Project Authors (https://github.com/Omnibus-Type/Texturina) Texturina-Italic[opsz,wght].ttf: Copyright 2020 The Texturina Project A | @fontsource-variable/texturina@5.3.0 |
| Tilt Neon | OFL-1.1 | Copyright 2019 The Tilt Project Authors (https://github.com/googlefonts/Tilt-Fonts) | @fontsource/tilt-neon@5.3.0 |
| Tilt Prism | OFL-1.1 | Copyright 2019 The Tilt Project Authors (https://github.com/googlefonts/Tilt-Fonts) | @fontsource/tilt-prism@5.3.0 |
| Tilt Warp | OFL-1.1 | Copyright 2019 The Tilt Project Authors (https://github.com/googlefonts/Tilt-Fonts) | @fontsource/tilt-warp@5.3.0 |
| Tiny5 | OFL-1.1 | Copyright 2022-2024 The Tiny5 Project Authors (https://github.com/Gissio/font_tiny5) | @fontsource/tiny5@5.3.0 |
| Titan One | OFL-1.1 | Copyright (c) 2011 Rodrigo Fuenzalida (hello@rfuenzalida.com), with Reserved Font Name "Titan One" | @fontsource/titan-one@5.3.0 |
| Titillium Web | OFL-1.1 | Copyright (c) 2009-2011 by Accademia di Belle Arti di Urbino and students of MA course of Visual design. Some rights reserved. TitilliumWeb-ExtraLightItalic.ttf | @fontsource/titillium-web@5.3.0 |
| Turret Road | OFL-1.1 | Copyright 2018 The Turret Road Project Authors (https://github.com/noponies/turret-road) TurretRoad-Light.ttf: Copyright 2018 The Turret Road Project Authors (h | @fontsource/turret-road@5.3.0 |
| Ubuntu | UFL-1.0 | Copyright 2011 Canonical Ltd. Licensed under the Ubuntu Font Licence 1.0 Ubuntu-LightItalic.ttf: Copyright 2011 Canonical Ltd. Licensed under the Ubuntu Font Li | @fontsource/ubuntu@5.3.0 |
| Ubuntu Mono | UFL-1.0 | Copyright 2011 Canonical Ltd. Licensed under the Ubuntu Font Licence 1.0 UbuntuMono-Italic.ttf: Copyright 2011 Canonical Ltd. Licensed under the Ubuntu Font Lic | @fontsource/ubuntu-mono@5.3.0 |
| Ultra | Apache-2.0 | Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/ultra@5.3.0 |
| Unica One | OFL-1.1 | Copyright 2012 The Unica One Project Authors (https://github.com/etunni/unica) | @fontsource/unica-one@5.3.0 |
| UnifrakturCook | OFL-1.1 | Copyright (c) 2010 j. 'mach' wust (j.mach.wust@gmail.com) with Reserved Font Name UnifrakturCook. Copyright (c) 2009 Peter Wiegel (wiegel@peter-wiegel.de). This | @fontsource/unifrakturcook@5.3.0 |
| UnifrakturMaguntia | OFL-1.1 | Copyright (c) 2010 j. 'mach' wust (j.mach.wust@gmail.com) with Reserved Font Name UnifrakturMaguntia. Copyright (c) 2009 Peter Wiegel (wiegel@peter-wiegel.de).  | @fontsource/unifrakturmaguntia@5.3.0 |
| Urbanist | OFL-1.1 | Copyright 2021 The Urbanist Project Authors (https://github.com/coreyhu/Urbanist) Urbanist-Italic[wght].ttf: Copyright 2021 The Urbanist Project Authors (https: | @fontsource-variable/urbanist@5.3.0 |
| Vidaloka | OFL-1.1 | Copyright (c) 2011, Cyreal (www.cyreal.org) with Reserved Font Name "Vidaloka". | @fontsource/vidaloka@5.3.0 |
| Vina Sans | OFL-1.1 | Copyright 2023 The Vina Sans Project Authors (https://github.com/nguyentype/vinasans) | @fontsource/vina-sans@5.3.0 |
| Voltaire | OFL-1.1 | Copyright 2011 The Voltaire Project Authors (https://github.com/SorkinType/Voltaire) | @fontsource/voltaire@5.3.0 |
| VT323 | OFL-1.1 | Copyright 2011, The VT323 Project Authors (peter.hull@oikoi.com) | @fontsource/vt323@5.3.0 |
| Vujahday Script | OFL-1.1 | Copyright 2003 The Vujahday Script Project Authors (https://github.com/googlefonts/vujahday) | @fontsource/vujahday-script@5.3.0 |
| Waiting for the Sunrise | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/waiting-for-the-sunrise@5.3.0 |
| Wallpoet | OFL-1.1 | Copyright (c) 2011 by Lars Berggren (punktlars@gmail.com). All rights reserved. | @fontsource/wallpoet@5.3.0 |
| Whisper | OFL-1.1 | Copyright 1993-2022 The Whisper Project Authors (https://github.com/googlefonts/whisper) | @fontsource/whisper@5.3.0 |
| WindSong | OFL-1.1 | Copyright 2013 The WindSong Project Authors (https://github.com/googlefonts/windsong) WindSong-Medium.ttf: Copyright 2013 The WindSong Project Authors (https:// | @fontsource/windsong@5.3.0 |
| Work Sans | OFL-1.1 | Copyright 2019 The Work Sans Project Authors (https://github.com/weiweihuanghuang/Work-Sans) WorkSans-Italic[wght].ttf: Copyright 2019 The Work Sans Project Aut | @fontsource-variable/work-sans@5.3.0 |
| Workbench | OFL-1.1 | Copyright 2021 The Workbench Project Authors (https://github.com/jenskutilek/homecomputer-fonts) | @fontsource/workbench@5.3.0 |
| Yatra One | OFL-1.1 | Copyright 2014 The Yatra Project Authors. | @fontsource/yatra-one@5.3.0 |
| Yellowtail | Apache-2.0 | Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/L | @fontsource/yellowtail@5.3.0 |
| Yeseva One | OFL-1.1 | Copyright 2012 The Yeseva One Project Authors (lemonad@jovanny.ru), with Reserved Font Name "Yeseva". | @fontsource/yeseva-one@5.3.0 |
| Yesteryear | OFL-1.1 | Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Yesteryear" | @fontsource/yesteryear@5.3.0 |
| Zen Dots | OFL-1.1 | Copyright 2021 The Dots Project Authors (https://github.com/googlefonts/zen-dots) | @fontsource/zen-dots@5.3.0 |
| Zeyada | OFL-1.1 | Copyright (c) 2010, Kimberly Geswein (kimberlygeswein.com kimberlygeswein@gmail.com) | @fontsource/zeyada@5.3.0 |
<!-- fonts:end -->
