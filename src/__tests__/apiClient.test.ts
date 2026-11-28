import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson, postJson } from '../utils/apiClient';

describe('apiClient helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses JSON on 200 OK for getJson and postJson', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getJson<{ ok: boolean }>('/api/health')).resolves.toEqual({ ok: true });
    await expect(postJson<{ ok: boolean }>('/api/advisor', { prompt: 'test' })).resolves.toEqual({
      ok: true,
    });
  });

  it('throws descriptive error when response status is not ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
      })
    );

    await expect(getJson('/api/health')).rejects.toThrow('Request failed (503) for /api/health');
    await expect(postJson('/api/advisor', {})).rejects.toThrow(
      'Request failed (503) for /api/advisor'
    );
  });
});
