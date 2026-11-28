/**
 * Browser client for the Gemini generateContent REST API, bring-your-own-key.
 * The key is passed in by the caller from memory. It is never stored, logged or
 * written to the URL (sent in the x-goog-api-key header).
 *
 * The model only PROPOSES. Safety outcomes come from decision.js.
 */

export const DEFAULT_MODEL = 'gemini-3.1-flash-lite';
export const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const TIMEOUT_MS = 45000;
export const MAX_RETRIES = 3;
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_PX = 768;

/** Open-question prompt (benchmark condition "open"). No checklist. */
export const OPEN_PROMPT =
  'You are helping triage a photo of a snake. Respond with JSON only: {image_usable, top3:[{species (scientific name), p}...3], medically_important_venomous: yes|no|unsure}.';

/** Constrained checklist prompt (product + benchmark condition "checklist"). */
export function buildChecklistPrompt(regionLabel, speciesNames) {
  const sorted = [...speciesNames].sort((a, b) => a.localeCompare(b));
  return (
    `You are helping triage a photo of a snake taken in the region: ${regionLabel}. ` +
    `Choose ONLY from this regional checklist, or answer none_of_these if the snake is not on the list: ${sorted.join(', ')}. ` +
    'Respond with JSON only: {image_usable: true|false, top3: [{species: exactly as written in the checklist or none_of_these, p: 0-1}, ...3 items]}. ' +
    'Probabilities must reflect your real uncertainty and sum to at most 1. ' +
    'If the photo does not allow reliable identification, set image_usable false.'
  );
}

/** Remove a ```json fence if the model added one. */
export function stripFences(text) {
  return String(text ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

/** Parse model text into a JSON object, or null. Shape is validated later by decide(). */
export function parseJsonText(text) {
  try {
    const obj = JSON.parse(stripFences(text));
    return obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : null;
  } catch {
    return null;
  }
}

/**
 * Check an upload before sending it anywhere.
 * @returns {Promise<{ok: boolean, reason?: string}>}
 */
export async function validateImageFile(file, { maxBytes = MAX_FILE_BYTES } = {}) {
  if (!file || typeof file.size !== 'number') return { ok: false, reason: 'No file.' };
  if (!String(file.type || '').startsWith('image/')) return { ok: false, reason: 'Not an image file.' };
  if (file.size === 0) return { ok: false, reason: 'The file is empty.' };
  if (file.size > maxBytes) return { ok: false, reason: `The file is larger than ${Math.round(maxBytes / 1048576)} MB.` };
  try {
    const bmp = await createImageBitmap(file);
    bmp.close?.();
  } catch {
    return { ok: false, reason: 'The image could not be decoded (corrupt or unsupported format).' };
  }
  return { ok: true };
}

/** Downscale to at most maxPx on the longest side and re-encode as JPEG. Returns base64 (no prefix). */
export async function downscaleToJpeg(blob, maxPx = MAX_IMAGE_PX, quality = 0.85) {
  const bmp = await createImageBitmap(blob);
  const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const out = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  if (!out) throw new Error('Could not encode image');
  const buf = new Uint8Array(await out.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { base64: btoa(bin), mime: 'image/jpeg', width: w, height: h };
}

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * One generateContent call with timeout and retry/backoff on 429 and 5xx.
 * Never throws. Returns { parsed, text, error, modelVersion, attempts }.
 * error: null | {type:'timeout'|'rate_limit'|'http'|'network'|'malformed', status?, message?}
 * A malformed answer (not a JSON object) has parsed=null and error.type='malformed';
 * pass `text` to decide() as the response to get the MALFORMED reason.
 */
export async function callGemini({
  apiKey,
  model = DEFAULT_MODEL,
  prompt,
  imageBase64,
  mime = 'image/jpeg',
  timeoutMs = TIMEOUT_MS,
  maxRetries = MAX_RETRIES,
  backoffMs = 1500,
  fetchImpl = (...a) => fetch(...a),
  sleep = defaultSleep,
}) {
  const body = JSON.stringify({
    contents: [{ role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: imageBase64 } }] }],
    generationConfig: { temperature: 0, responseMimeType: 'application/json' },
  });
  const url = `${API_BASE}/${encodeURIComponent(model)}:generateContent`;
  let attempts = 0;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts++;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (res.status === 429 || res.status >= 500) {
        lastError = res.status === 429 ? { type: 'rate_limit', status: 429 } : { type: 'http', status: res.status };
        if (attempt < maxRetries) {
          await sleep(backoffMs * 2 ** attempt);
          continue;
        }
        return { parsed: null, text: null, error: lastError, modelVersion: null, attempts };
      }
      if (!res.ok) {
        return { parsed: null, text: null, error: { type: 'http', status: res.status }, modelVersion: null, attempts };
      }
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
      const modelVersion = json?.modelVersion ?? null;
      const parsed = parseJsonText(text);
      if (!parsed) return { parsed: null, text, error: { type: 'malformed' }, modelVersion, attempts };
      return { parsed, text, error: null, modelVersion, attempts };
    } catch (e) {
      clearTimeout(timer);
      if (e?.name === 'AbortError') return { parsed: null, text: null, error: { type: 'timeout' }, modelVersion: null, attempts };
      return { parsed: null, text: null, error: { type: 'network', message: 'Network error' }, modelVersion: null, attempts };
    }
  }
  return { parsed: null, text: null, error: lastError, modelVersion: null, attempts };
}

/** Turn a callGemini() result into decide() input fields. */
export function toDecideInput(call) {
  if (!call) return { response: null, error: { type: 'network' } };
  if (call.error?.type === 'malformed') return { response: call.text ?? '', error: null };
  if (call.error) return { response: null, error: call.error };
  return { response: call.parsed, error: null };
}
