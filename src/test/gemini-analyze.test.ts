import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { geminiAnalyze } from '@/lib/gemini-analyze.server';

const request = (body: unknown) => new Request('http://localhost/api/gemini-analyze', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubEnv('GEMINI_API_KEY', 'test-only-key');
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); fetchMock.mockReset(); });
describe('gemini-analyze', () => {
  it('accepts requests without a profile or token', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Ответ' }] } }] }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
  it('allows cross-origin preflight without calling Google', async () => {
    const response = await geminiAnalyze(new Request('http://localhost/api/gemini-analyze', { method: 'OPTIONS' }));
    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each([{}, { prompt: '' }, { prompt: 123 }, { prompt: 'a'.repeat(8001) }])('validates prompt: %j', async body => {
    expect((await geminiAnalyze(request(body))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('calls gemini-2.5-flash and returns JSON text', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Ответ Gemini' }] } }] }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(await response.json()).toEqual({ response: 'Ответ Gemini' });
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    expect(JSON.parse(options.body).contents).toEqual([{ role: 'user', parts: [{ text: 'Привет' }] }]);
  });
  it('returns a setup error when the key is missing', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect((await geminiAnalyze(request({ prompt: 'Привет' }))).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('preserves quota errors without returning provider details', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'private upstream detail' }, { status: 429 }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain('private upstream detail');
  });
  it('explains unavailable model errors', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({}, { status: 404 }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain('gemini-2.5-flash');
  });
  it('rejects incomplete responses', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'Часть' }] } }] }));
    expect((await geminiAnalyze(request({ prompt: 'Привет' }))).status).toBe(502);
  });
});