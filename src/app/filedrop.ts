/**
 * File drops (import). Only drags that carry files and did NOT start inside the page count:
 * reordering layers, moving them on the canvas or dragging a thumbnail are internal and must
 * never show the import overlay. The overlay is cleared on every way a drag can end.
 */
export function initFileDrop(onDrop: (files: File[]) => void): void {
  let internalDrag = false;
  let depth = 0;
  const isFileDrag = (e: DragEvent): boolean => !internalDrag && !!e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  const endFileDrag = (): void => {
    depth = 0;
    document.body.classList.remove('dragging');
  };
  window.addEventListener('dragstart', () => {
    internalDrag = true;
    endFileDrag();
  });
  window.addEventListener('dragend', () => {
    internalDrag = false;
    endFileDrag();
  });
  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    depth++;
    document.body.classList.add('dragging');
  });
  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
    document.body.classList.add('dragging');
  });
  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0 || e.relatedTarget === null) endFileDrag();
  });
  window.addEventListener('drop', (e) => {
    const files = isFileDrag(e) ? [...(e.dataTransfer?.files ?? [])] : [];
    e.preventDefault(); // never let the browser navigate to a dropped file
    internalDrag = false;
    endFileDrag();
    if (files.length) onDrop(files);
  });
  // Safety nets: any of these means no file drag is in progress any more.
  for (const t of ['pointerdown', 'pointermove', 'blur'] as const) window.addEventListener(t, () => document.body.classList.contains('dragging') && endFileDrag(), true);
}
