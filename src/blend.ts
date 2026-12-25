/** Blend modes (canvas names) with their name in the interface. The shaders use their position. */
export const BLENDS = [
  ['source-over', 'Normal'],
  ['multiply', 'Multiplicar'],
  ['screen', 'Trama'],
  ['overlay', 'Superponer'],
  ['darken', 'Oscurecer'],
  ['lighten', 'Aclarar'],
  ['color-dodge', 'Sobreexponer color'],
  ['color-burn', 'Subexponer color'],
  ['hard-light', 'Luz fuerte'],
  ['soft-light', 'Luz suave'],
  ['difference', 'Diferencia'],
  ['exclusion', 'Exclusión'],
  ['hue', 'Tono'],
  ['saturation', 'Saturación'],
  ['color', 'Color'],
  ['luminosity', 'Luminosidad'],
] as const;
export type Blend = (typeof BLENDS)[number][0];

const IDS = new Set<unknown>(BLENDS.map(([id]) => id));
export const isBlend = (v: unknown): v is Blend => IDS.has(v);
