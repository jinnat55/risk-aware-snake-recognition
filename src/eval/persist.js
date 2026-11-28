/**
 * Benchmark progress autosave, so a reload can resume. Stores the runner state only:
 * species, photo metadata, model answers. Never the API key and never photo bytes.
 */
export const STORAGE_KEY = 'rasr.benchmark.v1';

const storageOf = (s) => s ?? (typeof localStorage !== 'undefined' ? localStorage : null);

/** Drop any key-like field defensively, wherever it is. */
export function stripSecrets(state) {
  return JSON.parse(JSON.stringify(state, (k, v) => (/^(apiKey|api_key|key)$/i.test(k) ? undefined : v)));
}

export function saveProgress(state, storage) {
  const st = storageOf(storage);
  if (!st) return false;
  try {
    st.setItem(STORAGE_KEY, JSON.stringify(stripSecrets(state)));
    return true;
  } catch {
    return false; // quota or private mode: download the state instead
  }
}

export function loadProgress(storage) {
  const st = storageOf(storage);
  try {
    const raw = st?.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearProgress(storage) {
  try {
    storageOf(storage)?.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
