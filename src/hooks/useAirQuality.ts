import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AIR_QUALITY_CACHE_TTL_MS,
  MOCK_BY_NEIGHBORHOOD,
  NEIGHBORHOODS,
  type MockTelemetryTemplate,
} from '../constants/airQuality';
import type { LiveAqiData, NeighborhoodOption } from '../types/aetherguard';
import { getJson, postJson } from '../utils/apiClient';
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
  if (pm25 <= 0) return Math.max(25, owmIndex * 40);
  if (pm25 <= 12) return Math.round((50 / 12) * pm25);
  if (pm25 <= 35.4) return Math.round(((100 - 51) / (35.4 - 12.1)) * (pm25 - 12.1) + 51);
  if (pm25 <= 55.4) return Math.round(((150 - 101) / (55.4 - 35.5)) * (pm25 - 35.5) + 101);
  if (pm25 <= 150.4) return Math.round(((200 - 151) / (150.4 - 55.5)) * (pm25 - 55.5) + 151);
  return Math.min(350, Math.round(201 + (pm25 - 150.5) * 0.8));
}

function formatTimestamp(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function buildCoordinates(
  neighborhood: NeighborhoodOption,
  fuzzEnabled: boolean
): LiveAqiData['coordinates'] {
  return {
    lat: fuzzEnabled ? fuzzCoordinate(neighborhood.lat) : neighborhood.lat,
    lng: fuzzEnabled ? fuzzCoordinate(neighborhood.lng) : neighborhood.lng,
    fuzzed: fuzzEnabled,
    precisionLabel: fuzzEnabled ? '~500m fuzz (2 decimal places)' : 'Exact neighborhood pin',
  };
}

function extractPollutant(
  pollutants: GoogleAirQualityResponse['pollutants'] = [],
  code: string,
  fallback: number
): number {
  const match = pollutants.find((p) => p.code === code);
  const value = match && match.concentration ? match.concentration.value : undefined;
  return Number(value ?? fallback);
}

async function fetchGoogleTelemetry(
  apiKey: string,
  coords: LiveAqiData['coordinates'],
  signal: AbortSignal,
  baseMock: MockTelemetryTemplate
): Promise<LiveAqiData> {
  const url = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`;
  const json = await postJson<GoogleAirQualityResponse>(
    url,
    {
      location: { latitude: coords.lat, longitude: coords.lng },
      extraComputations: ['POLLUTANT_CONCENTRATION', 'DOMINANT_POLLUTANT_CONCENTRATION'],
    },
    { signal }
  );

  const firstIndex = (json.indexes ?? [])[0];
  const universalAqi = Number(firstIndex ? (firstIndex.aqi ?? baseMock.aqi) : baseMock.aqi);
  return {
    ...baseMock,
    aqi: universalAqi,
    pm25: extractPollutant(json.pollutants, 'pm25', baseMock.pm25),
    pm10: extractPollutant(json.pollutants, 'pm10', baseMock.pm10),
    inversionActive: universalAqi > 100,
    coordinates: coords,
    source: 'google',
    updatedAt: formatTimestamp(),
  };
}

async function fetchOpenWeatherTelemetry(
  apiKey: string,
  coords: LiveAqiData['coordinates'],
  signal: AbortSignal,
  baseMock: MockTelemetryTemplate
): Promise<LiveAqiData> {
  const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${coords.lat}&lon=${coords.lng}&appid=${encodeURIComponent(apiKey)}`;
  const json = await getJson<OpenWeatherAirResponse>(url, { signal });
  const entry = (json.list ?? [])[0] ?? {};
  const components = entry.components ?? {};
  const pm25 = Number(components.pm2_5 ?? baseMock.pm25);
  const pm10 = Number(components.pm10 ?? baseMock.pm10);
  const mainAqi = entry.main ? Number(entry.main.aqi ?? 3) : 3;
  const usAqi = openWeatherIndexToUsAqi(mainAqi, pm25);

  return {
    ...baseMock,
    aqi: usAqi,
    pm25: Math.round(pm25 * 10) / 10,
    pm10: Math.round(pm10),
    inversionActive: usAqi > 100,
    coordinates: coords,
    source: 'openweather',
    updatedAt: formatTimestamp(),
  };
}

function resolveTelemetry(
  apiKey: string,
  provider: string,
  coords: LiveAqiData['coordinates'],
  signal: AbortSignal,
  baseMock: MockTelemetryTemplate
): Promise<LiveAqiData> {
  if (!apiKey) {
    return Promise.resolve({
      ...baseMock,
      coordinates: coords,
      source: 'mock',
      updatedAt: formatTimestamp(),
    });
  }
  return provider === 'google'
    ? fetchGoogleTelemetry(apiKey, coords, signal, baseMock)
    : fetchOpenWeatherTelemetry(apiKey, coords, signal, baseMock);
}

function getEnvTelemetryConfig() {
  const rawKey = import.meta.env.VITE_AIR_QUALITY_API_KEY;
  const rawProvider = import.meta.env.VITE_AIR_QUALITY_PROVIDER;
  return {
    apiKey: typeof rawKey === 'string' ? rawKey.trim() : '',
    provider: (typeof rawProvider === 'string' && rawProvider
      ? rawProvider
      : 'openweather'
    ).toLowerCase(),
  };
}

function readValidCache(cacheKey: string, bypassCache: boolean): LiveAqiData | null {
  if (bypassCache) return null;
  const cached = airQualityCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  return null;
}

function getNeighborhoodContext(selectedNeighborhoodId: string, fuzzEnabled: boolean) {
  const neighborhood =
    NEIGHBORHOODS.find((n) => n.id === selectedNeighborhoodId) ?? NEIGHBORHOODS[0];
  const coords = buildCoordinates(neighborhood, fuzzEnabled);
  const { apiKey, provider } = getEnvTelemetryConfig();
  return {
    coords,
    apiKey,
    provider,
    cacheKey: `${neighborhood.id}:${coords.lat}:${coords.lng}:${provider}:${Boolean(apiKey)}`,
    baseMock: MOCK_BY_NEIGHBORHOOD[neighborhood.id] ?? MOCK_BY_NEIGHBORHOOD.downtown,
  };
}

async function fetchWithCacheOrFallback(
  ctx: ReturnType<typeof getNeighborhoodContext>,
  signal: AbortSignal,
  bypassCache: boolean
): Promise<{ data: LiveAqiData; error: string | null }> {
  const cached = readValidCache(ctx.cacheKey, bypassCache);
  if (cached) return { data: cached, error: null };

  try {
    const resolved = await resolveTelemetry(
      ctx.apiKey,
      ctx.provider,
      ctx.coords,
      signal,
      ctx.baseMock
    );
    airQualityCache.set(ctx.cacheKey, {
      data: resolved,
      expiresAt: Date.now() + AIR_QUALITY_CACHE_TTL_MS,
    });
    return { data: resolved, error: null };
  } catch (err) {
    return {
      data: {
        ...ctx.baseMock,
        coordinates: ctx.coords,
        source: 'mock',
        updatedAt: formatTimestamp(),
      },
      error: err instanceof Error ? err.message : 'Unable to reach live telemetry.',
    };
  }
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
      setLoading(true);
      setError(null);

      const ctx = getNeighborhoodContext(selectedNeighborhoodId, fuzzEnabled);
      const outcome = await fetchWithCacheOrFallback(ctx, controller.signal, bypassCache);
      if (controller.signal.aborted) return;

      setData(outcome.data);
      setError(outcome.error);
      setLoading(false);
    },
    [selectedNeighborhoodId, fuzzEnabled]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchAirQuality(false), 0);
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
