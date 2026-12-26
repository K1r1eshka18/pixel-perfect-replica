import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { geminiAnalyze } from '@/lib/gemini-analyze.server';

const request = (body: unknown) => new Request('http://localhost/api/gemini-analyze', {
  method: 'POST', headers: { Authorization: 'Bearer test-session', 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubEnv('SUPABASE_URL', 'https://auth.example.test');
  vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'test-public-key');
  vi.stubEnv('GEMINI_API_KEY', 'test-only-key');
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValueOnce(Response.json({ id: '00000000-0000-4000-8000-000000000001' }));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); fetchMock.mockReset(); });
describe('gemini-analyze', () => {
  it('requires sign-in before calling Google', async () => {
    const response = await geminiAnalyze(new Request('http://localhost/api/gemini-analyze', { method: 'POST' }));
    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('rejects an invalid session', async () => {
    fetchMock.mockReset().mockResolvedValueOnce(Response.json({}, { status: 401 }));
    expect((await geminiAnalyze(request({ prompt: 'Привет' }))).status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it.each([{}, { prompt: '' }, { prompt: 123 }, { prompt: 'a'.repeat(8001) }])('validates prompt: %j', async body => {
    expect((await geminiAnalyze(request(body))).status).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('calls gemini-2.5-flash and returns JSON text', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'Ответ Gemini' }] } }] }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(await response.json()).toEqual({ response: 'Ответ Gemini' });
    const [url, options] = fetchMock.mock.calls[1] ?? [];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    expect(JSON.parse(options.body).contents).toEqual([{ role: 'user', parts: [{ text: 'Привет' }] }]);
  });
  it('returns a setup error when the key is missing', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect((await geminiAnalyze(request({ prompt: 'Привет' }))).status).toBe(503);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('preserves quota errors without returning provider details', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: 'private upstream detail' }, { status: 429 }));
    const response = await geminiAnalyze(request({ prompt: 'Привет' }));
    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain('private upstream detail');
  });
  it('rejects incomplete responses', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: 'Часть' }] } }] }));
    expect((await geminiAnalyze(request({ prompt: 'Привет' }))).status).toBe(502);
  });
});