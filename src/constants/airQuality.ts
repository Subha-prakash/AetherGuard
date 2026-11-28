import type { ForecastPoint, HouseholdProfile, NeighborhoodOption } from '../types/aetherguard';

/** Cache TTL in milliseconds (10 minutes). */
export const AIR_QUALITY_CACHE_TTL_MS = 10 * 60 * 1000;

/** Curated neighborhoods with distinct winter smog & microclimate profiles. */
export const NEIGHBORHOODS: NeighborhoodOption[] = [
  {
    id: 'downtown',
    name: 'Downtown Metro',
    district: 'Maplewood & Downtown',
    smogContext: 'Indo-Gangetic Plain winter thermal inversion',
    lat: 28.6139,
    lng: 77.209,
  },
  {
    id: 'maplewood',
    name: 'Maplewood Hub',
    district: 'Maplewood District',
    smogContext: 'Inland valley wood-smoke & inversion trap',
    lat: 28.5355,
    lng: 77.391,
  },
  {
    id: 'oakridge',
    name: 'Oakridge Heights',
    district: 'Oakridge North',
    smogContext: 'Elevated ridge with moderate morning haze',
    lat: 37.7749,
    lng: -122.4194,
  },
  {
    id: 'riverfront',
    name: 'Riverfront Park',
    district: 'Coastal Corridor',
    smogContext: 'Coastal urban traffic smog with afternoon sea-breeze dispersion',
    lat: 34.0195,
    lng: -118.4912,
  },
];

export interface MockTelemetryTemplate {
  aqi: number;
  pm25: number;
  pm10: number;
  temperatureC: number;
  humidityPct: number;
  dominantPollutant: string;
  inversionActive: boolean;
  inversionLiftTime: string;
  goldenWindow: string;
  neighborhoodName: string;
  smogContext: string;
  forecast24h: ForecastPoint[];
}

export const MOCK_BY_NEIGHBORHOOD: Record<string, MockTelemetryTemplate> = {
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
    smogContext: 'Indo-Gangetic Plain winter thermal inversion',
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
    smogContext: 'Inland valley wood-smoke & inversion trap',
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
    smogContext: 'Elevated ridge with moderate morning haze',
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
    temperatureC: 11,
    humidityPct: 71,
    dominantPollutant: 'PM2.5',
    inversionActive: false,
    inversionLiftTime: '12:30 PM',
    goldenWindow: '13:00 – 16:30',
    neighborhoodName: 'Riverfront Park',
    smogContext: 'Coastal urban traffic smog with afternoon sea-breeze dispersion',
    forecast24h: [
      { time: '08:00', aqi: 96, label: 'Breeze Mix' },
      { time: '11:30', aqi: 78, label: 'Moderate' },
      { time: '14:00', aqi: 48, label: 'Ventilation', isVentilationWindow: true },
      { time: '19:00', aqi: 84, label: 'Calm' },
    ],
  },
};

export const DEFAULT_PROFILE: HouseholdProfile = {
  housingType: '3rd Floor Apartment',
  vulnerableMembers: '2 Kids (4 & 7, Mild Asthma)',
  heatingAndCooking: 'Gas Stove & Radiators',
  commuteMode: 'Public Transit Commuter',
};

export const AQI_THRESHOLDS = {
  GOOD_MAX: 50,
  MODERATE_MAX: 100,
  SENSITIVE_MAX: 150,
  UNHEALTHY_MAX: 200,
  EMERGENCY_ALERT_MIN: 150,
} as const;
