/**
 * Address of the search Worker (worker/README.md), e.g. 'https://circuitek-gifs.NAME.workers.dev'.
 * THE ONLY PLACE to set it. Empty = no Worker: the search uses the old API directly.
 * (A build can override it with the VITE_GIF_WORKER_URL environment variable; the tests do.)
 */
const ADDRESS = 'https://circuitek-gifs.verdutek.workers.dev';

export const WORKER_URL: string = (import.meta.env.VITE_GIF_WORKER_URL as string | undefined) ?? ADDRESS;
