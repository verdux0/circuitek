/**
 * Owner of the fonts: the library (public/fonts), the computer's fonts and the user's font
 * files; what is missing (fonts, characters) is remembered to be shown under the font.
 */
import { catalogLoaded, findEntry, loadCatalog, loadVariant, missingChars, setBundledFamilies, variantChoices, type FontEntry } from '../fontlib';
import { BUNDLED_FONTS, SYSTEM_FONTS, ensureFont, textWeight, type TextProps } from '../text';
import { toast } from '../ui/toast';

const WEIGHT_NAMES: Record<number, string> = { 100: 'Fina', 200: 'Extraligera', 300: 'Ligera', 400: 'Normal', 500: 'Media', 600: 'Seminegrita', 700: 'Negrita', 800: 'Extranegrita', 900: 'Black' };
const GENERIC_FONTS = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];
const isLibId = (id?: string): boolean => !!id && !id.includes(':');

export class FontManager {
  /** Families installed on the computer (once the user allows listing them). */
  local: string[] = [];
  /** Families loaded from font files. */
  readonly files: string[] = [];
  /** Bumped when the lists above change. */
  version = 0;
  /** Bumped when a font finishes loading late, so the GPU re-rasterizes text (the key is not in the doc). */
  epoch = 0;
  /** Font file bytes by family (for saving projects that use them). */
  private readonly blobs = new Map<string, Blob>();
  /** fontId (or family) of fonts that could not be found / loaded: shown under the font. */
  private readonly missing = new Set<string>();
  /** Characters of each text layer that its font does not cover. */
  private readonly glyphGaps = new Map<string, string>();
  private readonly warned = new Set<string>();

  constructor() {
    setBundledFamilies(BUNDLED_FONTS);
  }

  readonly fileOf = (family: string): Blob | undefined => this.blobs.get(family);
  /** Registers a font file the browser has already loaded. */
  addFile(family: string, blob: Blob): void {
    if (!this.files.includes(family)) this.files.push(family);
    this.missing.delete(`user:${family}`);
    this.blobs.set(family, blob);
    this.version++;
  }
  /** Loads the stored bytes of a user font; false when they are unreadable (the text falls back). */
  async restoreFile(family: string, blob: Blob): Promise<boolean> {
    try {
      const face = new FontFace(family, await blob.arrayBuffer());
      await face.load();
      document.fonts.add(face);
    } catch {
      return false;
    }
    this.addFile(family, blob);
    return true;
  }
  /** Keeps the bytes of a font that is not loaded (project being imported). */
  keepFile(family: string, blob: Blob): void {
    if (!this.blobs.has(family)) this.blobs.set(family, blob);
  }

  private warnOnce(key: string, msg: string): void {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    console.warn(`[fuentes] ${msg}`);
    toast(msg);
  }
  /** Fonts usable without the catalog (bundled, system, computer, user files, CSS generics). */
  private knownOutsideCatalog(f: string): boolean {
    return BUNDLED_FONTS.includes(f) || SYSTEM_FONTS.includes(f) || this.local.includes(f) || this.files.includes(f) || GENERIC_FONTS.includes(f);
  }
  private entryOf(t: TextProps): FontEntry | null {
    return catalogLoaded() ? findEntry(isLibId(t.fontId) ? t.fontId : undefined, t.font) : null;
  }
  /** Catalog entry of a text's font; loads the catalog only when the text needs it. */
  private async libraryEntry(t: TextProps): Promise<FontEntry | null> {
    const needs = isLibId(t.fontId) || (!t.fontId && !this.knownOutsideCatalog(t.font));
    if (needs && !(await loadCatalog())) return null;
    return this.entryOf(t);
  }

  /**
   * Loads the font a text needs before it is measured or rasterized: the exact library variant
   * (only the files its characters need) or a browser / system / user font. Problems are shown
   * (toast + note under the font), never swallowed, and the layer keeps its fontId.
   */
  async load(t: TextProps, layerId?: string): Promise<void> {
    const e = await this.libraryEntry(t);
    if (e) return this.loadFromLibrary(t, e, layerId);
    const key = t.fontId ?? t.font;
    if (layerId) this.glyphGaps.delete(layerId);
    const lost = isLibId(t.fontId) || (t.fontId?.startsWith('user:') && !this.files.includes(t.font)) || (!t.fontId && !this.knownOutsideCatalog(t.font) && !catalogLoaded());
    if (lost) {
      this.missing.add(key);
      this.warnOnce(`miss:${key}`, `La fuente «${t.font}» no está disponible aquí: se usa una alternativa temporal y se conserva tu elección.`);
    } else this.missing.delete(key);
    await ensureFont(t, t.content.slice(0, 40) || 'AaÑñ');
  }
  private async loadFromLibrary(t: TextProps, e: FontEntry, layerId?: string): Promise<void> {
    const key = t.fontId ?? t.font;
    const ok = await loadVariant(e, textWeight(t), t.italic, t.content.slice(0, 200) || 'A');
    if (ok) this.missing.delete(key);
    else {
      this.missing.add(key);
      this.warnOnce(`load:${key}`, `No se pudo cargar «${e.family}»: se dibuja con una fuente alternativa. Elígela otra vez para reintentar.`);
      this.warned.delete(`load:${key}`);
    }
    const gaps = missingChars(t.content, e.subsets, catalogLoaded()?.unicodeRanges ?? null).join('');
    if (layerId) {
      if (gaps) this.glyphGaps.set(layerId, gaps);
      else this.glyphGaps.delete(layerId);
    }
    if (gaps) this.warnOnce(`gaps:${key}:${gaps}`, `«${e.family}» no tiene ${gaps.slice(0, 12)}: esos caracteres se dibujan con otra fuente.`);
  }

  /** Weight / style choices of a text's font; null when it has no known variants. */
  variants(t: TextProps): { value: string; label: string }[] | null {
    const e = this.entryOf(t);
    if (!e) return null;
    return variantChoices(e).map((c) => ({ value: `${c.weight}${c.italic ? 'i' : ''}`, label: `${WEIGHT_NAMES[c.weight] ?? c.weight} ${c.weight}${c.italic ? ' · cursiva' : ''}` }));
  }
  /** Warning shown under the font of a layer, '' when all is fine. */
  note(t: TextProps, layerId: string | null): string {
    if (this.missing.has(t.fontId ?? t.font)) return `«${t.font}» no está disponible: se muestra una alternativa (tu elección se conserva).`;
    const gaps = layerId ? this.glyphGaps.get(layerId) : undefined;
    return gaps ? `Faltan en esta fuente: ${gaps.slice(0, 16)} (se dibujan con otra). Prueba otra fuente.` : '';
  }
}
