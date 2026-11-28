import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAirQualityCache, useAirQuality } from '../hooks/useAirQuality';
import { fuzzCoordinate } from '../utils/aqi';

describe('useAirQuality & coordinate fuzzing', () => {
  beforeEach(() => {
    clearAirQualityCache();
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
});
