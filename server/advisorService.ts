import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';

/** Incoming request payload shape for POST /api/advisor. */
export interface AdvisorRequestBody {
  prompt?: unknown;
  householdProfile?: {
    housingType?: unknown;
    vulnerableMembers?: unknown;
    heatingAndCooking?: unknown;
    commuteMode?: unknown;
  };
  liveAqiData?: {
    aqi?: unknown;
    pm25?: unknown;
    pm10?: unknown;
    neighborhoodName?: unknown;
    smogContext?: unknown;
    inversionActive?: unknown;
    goldenWindow?: unknown;
  };
}

/** Strict structured JSON output returned by the Gemini advisor endpoint. */
export interface AdvisorStructuredResponse {
  currentHabit: string;
  lowEmissionAlternative: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
  costTier: 'Free' | 'Low-Cost' | 'Upgrade';
  effortLevel: 'Low' | 'Medium' | 'High';
  physiologicalExplanation: string;
}

/** Envelope returned by `/api/advisor`. */
export interface AdvisorServiceResult {
  status: number;
  body:
    | { error: string }
    | { recommendation: AdvisorStructuredResponse; source: 'gemini' | 'fallback'; cached: boolean };
}

interface CacheEntry {
  recommendation: AdvisorStructuredResponse;
  source: 'gemini' | 'fallback';
  expiresAt: number;
}

const ADVISOR_CACHE_TTL_MS = 10 * 60 * 1000;
const advisorCache = new Map<string, CacheEntry>();

/** Clears the in-memory advisor response cache (useful for testing). */
export function clearAdvisorCache(): void {
  advisorCache.clear();
}

/** Returns current number of cached advisor entries. */
export function getAdvisorCacheSize(): number {
  return advisorCache.size;
}

/** Strips unsafe angle brackets and bounds string length. */
export function sanitizeInputString(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function clampMetric(value: unknown, fallback: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(max, num);
}

function buildCacheKey(
  prompt: string,
  profile: Record<string, string>,
  neighborhoodName: string,
  aqi: number
): string {
  const payload = JSON.stringify({
    prompt: prompt.toLowerCase(),
    profile,
    neighborhoodName: neighborhoodName.toLowerCase(),
    aqiBucket: Math.round(aqi / 10) * 10,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function buildCookingFallback(aqi: number, smogContext: string): AdvisorStructuredResponse {
  return {
    currentHabit: `High-heat searing on an unvented gas stove during AQI ${aqi} (${smogContext})`,
    lowEmissionAlternative:
      'Pre-run range hood 2 mins prior, cook on rear burners with lids, or use electric induction/air-fryer',
    exposureSavedUgM3: 82,
    emissionsAvoidedKg: 1.4,
    costTier: 'Free',
    effortLevel: 'Low',
    physiologicalExplanation:
      'Unvented gas combustion emits ultrafine PM2.5 and NO2 that inflame bronchial linings, amplifying outdoor winter smog burden in children and asthma-prone lungs.',
  };
}

function buildVentilationFallback(pm25: number, smogContext: string): AdvisorStructuredResponse {
  return {
    currentHabit: `Keeping street-facing windows cracked during ${smogContext} (${pm25} µg/m³ PM2.5)`,
    lowEmissionAlternative:
      'Seal perimeter drafts now; run a 4-filter MERV-13 Corsi-Rosenthal box and flush cross-ventilation only during the afternoon dispersion window',
    exposureSavedUgM3: 54,
    emissionsAvoidedKg: 0.8,
    costTier: 'Low-Cost',
    effortLevel: 'Low',
    physiologicalExplanation:
      'Thermal inversions trap cold dense air and combustion aerosols near street level until afternoon solar mixing lifts the boundary layer, dropping outdoor PM2.5 by over 45%.',
  };
}

/** Builds a deterministic, evidence-based fallback recommendation when Gemini is unavailable. */
export function buildFallbackRecommendation(
  prompt: string,
  aqi: number,
  pm25: number,
  smogContext: string
): AdvisorStructuredResponse {
  const lower = prompt.toLowerCase();
  if (/cook|dinner|stove/.test(lower)) {
    return buildCookingFallback(aqi, smogContext);
  }
  if (/window|ventilat|purifier|diy/.test(lower)) {
    return buildVentilationFallback(pm25, smogContext);
  }
  return {
    currentHabit: `Outdoor transit or vigorous exercise during peak ${smogContext} (AQI ${aqi})`,
    lowEmissionAlternative:
      'Shift to Electric Bus / Metro Express for peak hours and reschedule outdoor walks to the afternoon dispersion valley',
    exposureSavedUgM3: Math.max(24, Math.round(pm25 * 0.55)),
    emissionsAvoidedKg: 4.2,
    costTier: 'Free',
    effortLevel: 'Low',
    physiologicalExplanation:
      'Fine particulate matter (PM2.5 <= 2.5 µm) bypasses nasal cilia and crosses alveolar membranes into systemic circulation. Lowering minute ventilation during peak AQI cuts inhaled dose dramatically.',
  };
}

function pickText(value: unknown, maxLen: number, fallback: string): string {
  return sanitizeInputString(value, maxLen) || fallback;
}

function parseProfile(hp: AdvisorRequestBody['householdProfile'] = {}) {
  return {
    housingType: pickText(hp.housingType, 120, 'Apartment'),
    vulnerableMembers: pickText(hp.vulnerableMembers, 120, 'General household'),
    heatingAndCooking: pickText(hp.heatingAndCooking, 120, 'Gas stove & radiator'),
    commuteMode: pickText(hp.commuteMode, 120, 'Public transit'),
  };
}

function parseNormalizedContext(body: AdvisorRequestBody) {
  const live = body.liveAqiData ?? {};
  return {
    profile: parseProfile(body.householdProfile),
    aqi: clampMetric(live.aqi, 168, 500),
    pm25: clampMetric(live.pm25, 88.4, 1000),
    pm10: clampMetric(live.pm10, 142, 1000),
    neighborhoodName: pickText(live.neighborhoodName, 120, 'Downtown Metro'),
    smogContext: pickText(live.smogContext, 160, 'Winter thermal inversion smog'),
    goldenWindow: pickText(live.goldenWindow, 60, '14:00 – 15:30'),
  };
}

async function queryGeminiModel(
  apiKey: string,
  prompt: string,
  ctx: ReturnType<typeof parseNormalizedContext>
): Promise<AdvisorStructuredResponse> {
  const ai = new GoogleGenAI({ apiKey });
  const systemContext = [
    'You are AetherGuard, a clinical-grade GenAI Winter Smog & Urban Air Quality Assistant.',
    `Live Telemetry: Neighborhood=${ctx.neighborhoodName}, Microclimate=${ctx.smogContext}, AQI=${ctx.aqi}, PM2.5=${ctx.pm25} µg/m³, PM10=${ctx.pm10} µg/m³, Golden Ventilation Window=${ctx.goldenWindow}.`,
    `Household Profile: Housing=${ctx.profile.housingType}, Vulnerable=${ctx.profile.vulnerableMembers}, Heating/Cooking=${ctx.profile.heatingAndCooking}, Commute=${ctx.profile.commuteMode}.`,
    'Return a practical, empathetic, evidence-based Current Habit vs Low-Emission Alternative comparison tailored to the user question, local microclimate, and household profile.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `${systemContext}\n\nUser Question: ${prompt}`,
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: Type.OBJECT,
        properties: {
          currentHabit: { type: Type.STRING },
          lowEmissionAlternative: { type: Type.STRING },
          exposureSavedUgM3: { type: Type.NUMBER },
          emissionsAvoidedKg: { type: Type.NUMBER },
          costTier: { type: Type.STRING, enum: ['Free', 'Low-Cost', 'Upgrade'] },
          effortLevel: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
          physiologicalExplanation: { type: Type.STRING },
        },
        required: [
          'currentHabit',
          'lowEmissionAlternative',
          'exposureSavedUgM3',
          'emissionsAvoidedKg',
          'costTier',
          'effortLevel',
          'physiologicalExplanation',
        ],
      },
    },
  });

  return JSON.parse(response.text ?? '{}') as AdvisorStructuredResponse;
}

function hasValidApiKey(rawApiKey?: string): rawApiKey is string {
  const trimmed = rawApiKey?.trim() ?? '';
  return Boolean(trimmed) && trimmed !== 'your_gemini_api_key_here';
}

function cacheAndReturn(
  cacheKey: string,
  recommendation: AdvisorStructuredResponse,
  source: 'gemini' | 'fallback'
): AdvisorServiceResult {
  advisorCache.set(cacheKey, {
    recommendation,
    source,
    expiresAt: Date.now() + ADVISOR_CACHE_TTL_MS,
  });
  return { status: 200, body: { recommendation, source, cached: false } };
}

/**
 * Validates, caches, and resolves an advisor request via Gemini 2.5 Flash or deterministic fallback.
 */
export async function resolveAdvisorRequest(
  rawBody: unknown,
  rawApiKey?: string
): Promise<AdvisorServiceResult> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as AdvisorRequestBody;
  const prompt = sanitizeInputString(body.prompt, 500);

  if (prompt.length < 3) {
    return { status: 400, body: { error: 'Prompt must be between 3 and 500 characters.' } };
  }

  const ctx = parseNormalizedContext(body);
  const cacheKey = buildCacheKey(prompt, ctx.profile, ctx.neighborhoodName, ctx.aqi);
  const cached = advisorCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      status: 200,
      body: { recommendation: cached.recommendation, source: cached.source, cached: true },
    };
  }

  if (!hasValidApiKey(rawApiKey)) {
    return cacheAndReturn(
      cacheKey,
      buildFallbackRecommendation(prompt, ctx.aqi, ctx.pm25, ctx.smogContext),
      'fallback'
    );
  }

  try {
    return cacheAndReturn(cacheKey, await queryGeminiModel(rawApiKey, prompt, ctx), 'gemini');
  } catch (error) {
    console.error('Gemini API error, returning deterministic fallback:', error);
    return {
      status: 200,
      body: {
        recommendation: buildFallbackRecommendation(prompt, ctx.aqi, ctx.pm25, ctx.smogContext),
        source: 'fallback',
        cached: false,
      },
    };
  }
}
