import { describe, it, expect, vi } from 'vitest';
import { callGemini, buildChecklistPrompt, stripFences, parseJsonText, toDecideInput, OPEN_PROMPT, DEFAULT_MODEL } from './gemini.js';

const ok = (text, modelVersion = 'gemini-x-001') => ({
  ok: true,
  status: 200,
  json: async () => ({ modelVersion, candidates: [{ content: { parts: [{ text }] } }] }),
});
const status = (s) => ({ ok: false, status: s, json: async () => ({}) });
const base = { apiKey: 'k', prompt: 'p', imageBase64: 'AAAA', sleep: async () => {} };

describe('gemini client', () => {
  it('has the pinned default model and both prompts', () => {
    expect(DEFAULT_MODEL).toBe('gemini-3.1-flash-lite');
    expect(OPEN_PROMPT).toContain('medically_important_venomous');
    const p = buildChecklistPrompt('South Asia', ['b b', 'a a']);
    expect(p).toContain('region: South Asia');
    expect(p).toContain('a a, b b');
    expect(p).toContain('none_of_these');
  });
  it('strips fences and parses', () => {
    expect(stripFences('```json\n{"a":1}\n```')).toBe('{"a":1}');
    expect(parseJsonText('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJsonText('nope')).toBeNull();
    expect(parseJsonText('[1]')).toBeNull();
  });
  it('sends temperature 0, json mime, key in header not URL', async () => {
    const f = vi.fn().mockResolvedValue(ok('{"image_usable":true,"top3":[]}'));
    const r = await callGemini({ ...base, fetchImpl: f });
    const [url, init] = f.mock.calls[0];
    expect(url).not.toContain('key=');
    expect(url).toContain('gemini-3.1-flash-lite:generateContent');
    expect(init.headers['x-goog-api-key']).toBe('k');
    const body = JSON.parse(init.body);
    expect(body.generationConfig).toEqual({ temperature: 0, responseMimeType: 'application/json' });
    expect(r.error).toBeNull();
    expect(r.modelVersion).toBe('gemini-x-001');
  });
  it('retries 429 then succeeds', async () => {
    const f = vi.fn().mockResolvedValueOnce(status(429)).mockResolvedValueOnce(status(503)).mockResolvedValueOnce(ok('{"a":1}'));
    const r = await callGemini({ ...base, fetchImpl: f });
    expect(r.error).toBeNull();
    expect(r.attempts).toBe(3);
  });
  it('gives rate_limit after max retries', async () => {
    const f = vi.fn().mockResolvedValue(status(429));
    const r = await callGemini({ ...base, fetchImpl: f });
    expect(f).toHaveBeenCalledTimes(4);
    expect(r.error.type).toBe('rate_limit');
  });
  it('maps malformed, http 400, timeout', async () => {
    const m = await callGemini({ ...base, fetchImpl: async () => ok('I think a cobra') });
    expect(m.error.type).toBe('malformed');
    expect(toDecideInput(m)).toEqual({ response: 'I think a cobra', error: null });
    const h = await callGemini({ ...base, fetchImpl: async () => status(400) });
    expect(h.error).toEqual({ type: 'http', status: 400 });
    const t = await callGemini({
      ...base,
      timeoutMs: 5,
      fetchImpl: (_u, init) => new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('x'), { name: 'AbortError' })))),
    });
    expect(t.error.type).toBe('timeout');
  });
});
