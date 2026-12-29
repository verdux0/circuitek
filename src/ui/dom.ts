/** Element of index.html by id (they are all there when the app starts). */
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Text (layer, file, font names…) made safe inside innerHTML templates, attributes included. */
export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** The user has selected text on the page. */
export function hasTextSelection(): boolean {
  return (window.getSelection()?.toString() ?? '') !== '';
}

/** Calls `use` with the files chosen in a file input, ready to choose the same ones again. */
export function onFiles(input: HTMLInputElement, use: (files: File[]) => void): void {
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length) use(files);
  });
}
/** Adds a hidden file input to the page; returns the function that opens the file dialog. */
export function hiddenFileInput(accept: string, use: (file: File) => void): () => void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = accept;
  input.hidden = true;
  document.body.append(input);
  onFiles(input, ([f]) => use(f));
  return () => input.click();
}
