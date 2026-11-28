import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AIR_QUALITY_CACHE_TTL_MS,
  MOCK_BY_NEIGHBORHOOD,
  NEIGHBORHOODS,
} from '../constants/airQuality';
import type { LiveAqiData } from '../types/aetherguard';
import { fuzzCoordinate } from '../utils/aqi';

interface GoogleAirQualityResponse {
  indexes?: Array<{ aqi?: number }>;
  pollutants?: Array<{ code?: string; concentration?: { value?: number } }>;
}

interface OpenWeatherAirResponse {
  list?: Array<{
    main?: { aqi?: number };
    components?: { pm2_5?: number; pm10?: number };
  }>;
}

interface AirQualityCacheEntry {
  data: LiveAqiData;
  expiresAt: number;
}

const airQualityCache = new Map<string, AirQualityCacheEntry>();

/** Clears the in-memory air quality cache (primarily for unit tests). */
export function clearAirQualityCache(): void {
  airQualityCache.clear();
}

function openWeatherIndexToUsAqi(owmIndex: number, pm25: number): number {
  if (pm25 > 0) {
    if (pm25 <= 12) return Math.round((50 / 12) * pm25);
    if (pm25 <= 35.4) return Math.round(((100 - 51) / (35.4 - 12.1)) * (pm25 - 12.1) + 51);
    if (pm25 <= 55.4) return Math.round(((150 - 101) / (55.4 - 35.5)) * (pm25 - 35.5) + 101);
    if (pm25 <= 150.4) return Math.round(((200 - 151) / (150.4 - 55.5)) * (pm25 - 55.5) + 151);
    return Math.min(350, Math.round(201 + (pm25 - 150.5) * 0.8));
  }
  return Math.max(25, owmIndex * 40);
}

/**
 * Fetches hyperlocal air quality telemetry with 2-decimal-place coordinate fuzzing,
 * a 10-minute in-memory TTL cache, and AbortController cleanup.
 */
export function useAirQuality() {
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('downtown');
  const [fuzzEnabled, setFuzzEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LiveAqiData | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchAirQuality = useCallback(
    async (bypassCache = false) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);

      const neighborhood =
        NEIGHBORHOODS.find((n) => n.id === selectedNeighborhoodId) ?? NEIGHBORHOODS[0];

      const txLat = fuzzEnabled ? fuzzCoordinate(neighborhood.lat) : neighborhood.lat;
      const txLng = fuzzEnabled ? fuzzCoordinate(neighborhood.lng) : neighborhood.lng;
      const precisionLabel = fuzzEnabled
        ? '~500m fuzz (2 decimal places)'
        : 'Exact neighborhood pin';

      const apiKey = import.meta.env.VITE_AIR_QUALITY_API_KEY?.trim();
      const provider = (import.meta.env.VITE_AIR_QUALITY_PROVIDER || 'openweather').toLowerCase();
      const cacheKey = `${neighborhood.id}:${txLat}:${txLng}:${provider}:${Boolean(apiKey)}`;

      if (!bypassCache) {
        const cached = airQualityCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          setData(cached.data);
          setLoading(false);
          return;
        }
      }

      const baseMock = MOCK_BY_NEIGHBORHOOD[neighborhood.id] ?? MOCK_BY_NEIGHBORHOOD.downtown;

      if (!apiKey) {
        const mockData: LiveAqiData = {
          ...baseMock,
          coordinates: {
            lat: txLat,
            lng: txLng,
            fuzzed: fuzzEnabled,
            precisionLabel,
          },
          source: 'mock',
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        airQualityCache.set(cacheKey, {
          data: mockData,
          expiresAt: Date.now() + AIR_QUALITY_CACHE_TTL_MS,
        });
        if (!controller.signal.aborted) {
          setData(mockData);
          setLoading(false);
        }
        return;
      }

      try {
        let resolvedData: LiveAqiData;

        if (provider === 'google') {
          const res = await fetch(
            `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: controller.signal,
              body: JSON.stringify({
                location: { latitude: txLat, longitude: txLng },
                extraComputations: ['POLLUTANT_CONCENTRATION', 'DOMINANT_POLLUTANT_CONCENTRATION'],
              }),
            }
          );

          if (!res.ok) throw new Error(`Google Air Quality API returned ${res.status}`);
          const json = (await res.json()) as GoogleAirQualityResponse;
          const universalAqi = json.indexes?.[0]?.aqi ?? baseMock.aqi;
          const pm25Entry = json.pollutants?.find((p) => p.code === 'pm25');
          const pm10Entry = json.pollutants?.find((p) => p.code === 'pm10');

          resolvedData = {
            ...baseMock,
            aqi: Number(universalAqi) || baseMock.aqi,
            pm25: Number(pm25Entry?.concentration?.value) || baseMock.pm25,
            pm10: Number(pm10Entry?.concentration?.value) || baseMock.pm10,
            inversionActive: Number(universalAqi) > 100,
            coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
            source: 'google',
            updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        } else {
          const res = await fetch(
            `https://api.openweathermap.org/data/2.5/air_pollution?lat=${txLat}&lon=${txLng}&appid=${encodeURIComponent(apiKey)}`,
            { signal: controller.signal }
          );
          if (!res.ok) throw new Error(`OpenWeather Air Pollution API returned ${res.status}`);
          const json = (await res.json()) as OpenWeatherAirResponse;
          const entry = json.list?.[0];
          const pm25 = Number(entry?.components?.pm2_5) || baseMock.pm25;
          const pm10 = Number(entry?.components?.pm10) || baseMock.pm10;
          const usAqi = openWeatherIndexToUsAqi(Number(entry?.main?.aqi) || 3, pm25);

          resolvedData = {
            ...baseMock,
            aqi: usAqi,
            pm25: Math.round(pm25 * 10) / 10,
            pm10: Math.round(pm10),
            inversionActive: usAqi > 100,
            coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
            source: 'openweather',
            updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }

        airQualityCache.set(cacheKey, {
          data: resolvedData,
          expiresAt: Date.now() + AIR_QUALITY_CACHE_TTL_MS,
        });
        setData(resolvedData);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach live telemetry; using cached fallback.'
        );
        setData({
          ...baseMock,
          coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
          source: 'mock',
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [selectedNeighborhoodId, fuzzEnabled]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchAirQuality(false);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [fetchAirQuality]);

  return {
    data,
    loading,
    error,
    neighborhoods: NEIGHBORHOODS,
    selectedNeighborhoodId,
    setSelectedNeighborhoodId,
    fuzzEnabled,
    setFuzzEnabled,
    refresh: () => fetchAirQuality(true),
  };
}
