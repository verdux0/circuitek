/**
 * What a GIF search is doing, for whoever is waiting (the line under «Buscando…»). Only what is
 * known: who has been asked, how that source searches and how long it usually takes.
 */
import { SEARCH_TIMEOUT, WORKER_TIMEOUT } from './client';

/** worker = circuitek's Worker; api = the old API; fallback = the old API after the Worker failed. */
export type SearchStep = 'worker' | 'api' | 'fallback';

const LINES: Record<SearchStep, [from: number, text: string][]> = {
  worker: [
    [0, 'Preguntando a gifcities.org'],
    [1, 'gifcities.org compara tu búsqueda con sus GIF, por texto y por significado'],
    [2.5, `Tarda un poco; si no contesta en ${WORKER_TIMEOUT / 1000} s, pruebo con el buscador original`],
  ],
  api: [
    [0, 'Preguntando al Internet Archive'],
    [1.5, 'Busca tu palabra en las direcciones de más de 4 millones de GIF'],
    [4, 'Este buscador suele tardar unos 7 s'],
    [10, `Tarda más de lo normal; espero hasta ${SEARCH_TIMEOUT / 1000} s`],
  ],
  fallback: [
    [0, 'Cambiando al buscador original del Internet Archive'],
    [1.5, 'Busca tu palabra en las direcciones de más de 4 millones de GIF'],
    [4, 'Este buscador suele tardar unos 7 s'],
    [10, `Tarda más de lo normal; espero hasta ${SEARCH_TIMEOUT / 1000} s`],
  ],
};

/** The line for a step that started `seconds` ago, with the seconds once there are any. */
export function stepText(step: SearchStep, seconds: number): string {
  const s = Math.max(0, seconds);
  const text = LINES[step].filter(([from]) => s >= from).at(-1)![1];
  return s >= 1 ? `${text} · ${Math.floor(s)} s` : `${text}…`;
}
