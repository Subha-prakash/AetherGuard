import { renderHook, act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAirQualityCache, useAirQuality } from '../hooks/useAirQuality';
import { fuzzCoordinate } from '../utils/aqi';

describe('useAirQuality, caching, and provider fallbacks', () => {
  beforeEach(() => {
    clearAirQualityCache();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('fuzzes coordinates to 2 decimal places for neighborhood privacy', () => {
    expect(fuzzCoordinate(28.6139)).toBe(28.61);
    expect(fuzzCoordinate(77.209)).toBe(77.21);
    expect(fuzzCoordinate(-122.4194)).toBe(-122.42);
  });

  it('returns cached telemetry on repeated neighborhood selection and updates when fuzzing toggles', async () => {
    const { result } = renderHook(() => useAirQuality());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data?.coordinates.fuzzed).toBe(true);
    expect(result.current.data?.coordinates.lat).toBe(28.61);
    expect(result.current.data?.smogContext).toContain('Indo-Gangetic');

    act(() => {
      result.current.setFuzzEnabled(false);
    });

    await waitFor(() => {
      expect(result.current.data?.coordinates.fuzzed).toBe(false);
    });
    expect(result.current.data?.coordinates.lat).toBe(28.6139);

    act(() => {
      result.current.setSelectedNeighborhoodId('riverfront');
    });

    await waitFor(() => {
      expect(result.current.data?.neighborhoodName).toBe('Riverfront Park');
    });
    expect(result.current.data?.smogContext).toContain('Coastal');
  });

  it('uses OpenWeather API when configured and falls back cleanly on network errors', async () => {
    vi.stubEnv('VITE_AIR_QUALITY_API_KEY', 'test-key');
    vi.stubEnv('VITE_AIR_QUALITY_PROVIDER', 'openweather');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          list: [{ main: { aqi: 4 }, components: { pm2_5: 44.2, pm10: 95 } }],
        }),
      })
      .mockRejectedValueOnce(new Error('Network offline'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useAirQuality());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data?.source).toBe('openweather');
    expect(result.current.data?.pm25).toBe(44.2);

    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.error).toContain('Network offline');
    });
    expect(result.current.data?.source).toBe('mock');
  });

  it('supports Google Air Quality API provider when configured', async () => {
    vi.stubEnv('VITE_AIR_QUALITY_API_KEY', 'google-key');
    vi.stubEnv('VITE_AIR_QUALITY_PROVIDER', 'google');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          indexes: [{ aqi: 132 }],
          pollutants: [
            { code: 'pm25', concentration: { value: 49.5 } },
            { code: 'pm10', concentration: { value: 110 } },
          ],
        }),
      })
    );

    const { result } = renderHook(() => useAirQuality());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data?.source).toBe('google');
    expect(result.current.data?.aqi).toBe(132);
    expect(result.current.data?.pm25).toBe(49.5);
  });
});
