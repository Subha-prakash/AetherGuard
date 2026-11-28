import { useCallback, useEffect, useState } from 'react';
import type { LiveAqiData, NeighborhoodOption } from '../types/aetherguard';
import { fuzzCoordinate } from '../utils/aqi';

export const NEIGHBORHOODS: NeighborhoodOption[] = [
  { id: 'downtown', name: 'Downtown Metro', district: 'Maplewood & Downtown', lat: 40.7589, lng: -73.9851 },
  { id: 'maplewood', name: 'Maplewood Hub', district: 'Maplewood District', lat: 40.7421, lng: -73.9912 },
  { id: 'oakridge', name: 'Oakridge Heights', district: 'Oakridge North', lat: 40.7745, lng: -73.9632 },
  { id: 'riverfront', name: 'Riverfront Park', district: 'East Basin', lat: 40.7294, lng: -73.9748 },
];

const MOCK_BY_NEIGHBORHOOD: Record<string, Omit<LiveAqiData, 'coordinates' | 'source' | 'updatedAt'>> = {
  downtown: {
    aqi: 168,
    pm25: 88.4,
    pm10: 142,
    temperatureC: 3,
    humidityPct: 78,
    dominantPollutant: 'PM2.5',
    inversionActive: true,
    inversionLiftTime: '1:45 PM',
    goldenWindow: '14:00 – 15:30',
    neighborhoodName: 'Downtown Metro',
    forecast24h: [
      { time: '08:00', aqi: 172, label: 'Peak Trap' },
      { time: '11:30', aqi: 145, label: 'Trapped' },
      { time: '14:00', aqi: 94, label: 'Ventilation', isVentilationWindow: true },
      { time: '19:00', aqi: 160, label: 'Resurgence' },
    ],
  },
  maplewood: {
    aqi: 146,
    pm25: 62.1,
    pm10: 118,
    temperatureC: 4,
    humidityPct: 74,
    dominantPollutant: 'PM2.5',
    inversionActive: true,
    inversionLiftTime: '1:30 PM',
    goldenWindow: '13:45 – 15:30',
    neighborhoodName: 'Maplewood Hub',
    forecast24h: [
      { time: '08:00', aqi: 152, label: 'Morning Rush' },
      { time: '11:30', aqi: 128, label: 'Clearing' },
      { time: '14:00', aqi: 82, label: 'Ventilation', isVentilationWindow: true },
      { time: '19:00', aqi: 141, label: 'Wood Smoke' },
    ],
  },
  oakridge: {
    aqi: 112,
    pm25: 41.8,
    pm10: 89,
    temperatureC: 2,
    humidityPct: 68,
    dominantPollutant: 'PM2.5',
    inversionActive: true,
    inversionLiftTime: '1:15 PM',
    goldenWindow: '13:15 – 16:00',
    neighborhoodName: 'Oakridge Heights',
    forecast24h: [
      { time: '08:00', aqi: 124, label: 'Inversion' },
      { time: '11:30', aqi: 98, label: 'Moderate' },
      { time: '14:00', aqi: 64, label: 'Ventilation', isVentilationWindow: true },
      { time: '19:00', aqi: 108, label: 'Evening' },
    ],
  },
  riverfront: {
    aqi: 88,
    pm25: 29.5,
    pm10: 66,
    temperatureC: 4,
    humidityPct: 71,
    dominantPollutant: 'PM2.5',
    inversionActive: false,
    inversionLiftTime: '12:30 PM',
    goldenWindow: '13:00 – 16:30',
    neighborhoodName: 'Riverfront Park',
    forecast24h: [
      { time: '08:00', aqi: 96, label: 'Breeze Mix' },
      { time: '11:30', aqi: 78, label: 'Moderate' },
      { time: '14:00', aqi: 48, label: 'Ventilation', isVentilationWindow: true },
      { time: '19:00', aqi: 84, label: 'Calm' },
    ],
  },
};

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

export function useAirQuality() {
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState<string>('downtown');
  const [fuzzEnabled, setFuzzEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LiveAqiData | null>(null);

  const fetchAirQuality = useCallback(async () => {
    setLoading(true);
    setError(null);

    const neighborhood =
      NEIGHBORHOODS.find((n) => n.id === selectedNeighborhoodId) ?? NEIGHBORHOODS[0];

    const txLat = fuzzEnabled ? fuzzCoordinate(neighborhood.lat) : neighborhood.lat;
    const txLng = fuzzEnabled ? fuzzCoordinate(neighborhood.lng) : neighborhood.lng;
    const precisionLabel = fuzzEnabled ? '~500m fuzz (2 decimal places)' : 'Exact neighborhood pin';

    const apiKey = import.meta.env.VITE_AIR_QUALITY_API_KEY?.trim();
    const provider = (import.meta.env.VITE_AIR_QUALITY_PROVIDER || 'openweather').toLowerCase();

    const baseMock = MOCK_BY_NEIGHBORHOOD[neighborhood.id] ?? MOCK_BY_NEIGHBORHOOD.downtown;

    if (!apiKey) {
      await new Promise((r) => setTimeout(r, 220));
      setData({
        ...baseMock,
        coordinates: {
          lat: txLat,
          lng: txLng,
          fuzzed: fuzzEnabled,
          precisionLabel,
        },
        source: 'mock',
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      setLoading(false);
      return;
    }

    try {
      if (provider === 'google') {
        const res = await fetch(
          `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              location: { latitude: txLat, longitude: txLng },
              extraComputations: ['POLLUTANT_CONCENTRATION', 'DOMINANT_POLLUTANT_CONCENTRATION'],
            }),
          }
        );

        if (!res.ok) throw new Error(`Google Air Quality API returned ${res.status}`);
        const json = await res.json();
        const universalAqi = json?.indexes?.[0]?.aqi ?? baseMock.aqi;
        const pm25Entry = json?.pollutants?.find((p: { code?: string }) => p.code === 'pm25');
        const pm10Entry = json?.pollutants?.find((p: { code?: string }) => p.code === 'pm10');

        setData({
          ...baseMock,
          aqi: Number(universalAqi) || baseMock.aqi,
          pm25: Number(pm25Entry?.concentration?.value) || baseMock.pm25,
          pm10: Number(pm10Entry?.concentration?.value) || baseMock.pm10,
          inversionActive: Number(universalAqi) > 100,
          coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
          source: 'google',
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      } else {
        const res = await fetch(
          `https://api.openweathermap.org/data/2.5/air_pollution?lat=${txLat}&lon=${txLng}&appid=${encodeURIComponent(apiKey)}`
        );
        if (!res.ok) throw new Error(`OpenWeather Air Pollution API returned ${res.status}`);
        const json = await res.json();
        const entry = json?.list?.[0];
        const pm25 = Number(entry?.components?.pm2_5) || baseMock.pm25;
        const pm10 = Number(entry?.components?.pm10) || baseMock.pm10;
        const usAqi = openWeatherIndexToUsAqi(Number(entry?.main?.aqi) || 3, pm25);

        setData({
          ...baseMock,
          aqi: usAqi,
          pm25: Math.round(pm25 * 10) / 10,
          pm10: Math.round(pm10),
          inversionActive: usAqi > 100,
          coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
          source: 'openweather',
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach live telemetry; using cached fallback.');
      setData({
        ...baseMock,
        coordinates: { lat: txLat, lng: txLng, fuzzed: fuzzEnabled, precisionLabel },
        source: 'mock',
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setLoading(false);
    }
  }, [selectedNeighborhoodId, fuzzEnabled]);

  useEffect(() => {
    void fetchAirQuality();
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
    refresh: fetchAirQuality,
  };
}
