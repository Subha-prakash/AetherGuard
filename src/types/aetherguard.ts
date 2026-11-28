export type ActiveTab =
  'command-dashboard' | 'ai-smog-advisor' | 'home-iaq-hub' | 'community-impact';

export interface ForecastPoint {
  time: string;
  aqi: number;
  label: string;
  isVentilationWindow?: boolean;
}

export interface NeighborhoodOption {
  id: string;
  name: string;
  district: string;
  smogContext: string;
  lat: number;
  lng: number;
}

export interface LiveAqiData {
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
  coordinates: {
    lat: number;
    lng: number;
    fuzzed: boolean;
    precisionLabel: string;
  };
  source: 'google' | 'openweather' | 'mock';
  updatedAt: string;
  forecast24h: ForecastPoint[];
}

export interface HouseholdProfile {
  housingType: string;
  vulnerableMembers: string;
  heatingAndCooking: string;
  commuteMode: string;
}

export interface AdvisorRecommendation {
  currentHabit: string;
  lowEmissionAlternative: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
  costTier: 'Free' | 'Low-Cost' | 'Upgrade';
  effortLevel: 'Low' | 'Medium' | 'High';
  physiologicalExplanation: string;
}

export interface AdvisorConversationItem {
  id: string;
  prompt: string;
  timestamp: string;
  recommendation: AdvisorRecommendation;
  source: 'gemini' | 'local' | 'fallback';
  cached?: boolean;
}
