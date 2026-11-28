import { GoogleGenAI, Type } from '@google/genai';

/** Structured recommendation returned by all AI providers and fallbacks. */
export interface AdvisorRecommendation {
  currentHabit: string;
  lowEmissionAlternative: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
  costTier: 'Free' | 'Low-Cost' | 'Upgrade';
  effortLevel: 'Low' | 'Medium' | 'High';
  physiologicalExplanation: string;
}

/** Normalized prompt, household, and telemetry context passed to AI providers. */
export interface AdvisorPromptContext {
  prompt: string;
  aqi: number;
  pm25: number;
  pm10: number;
  neighborhoodName: string;
  smogContext: string;
  goldenWindow: string;
  profile: {
    housingType: string;
    vulnerableMembers: string;
    heatingAndCooking: string;
    commuteMode: string;
  };
}

/** Result returned by `getAdvisorRecommendation`. */
export interface ProviderRecommendationResult {
  recommendation: AdvisorRecommendation;
  source: 'gemini' | 'local' | 'fallback';
}

interface LocalChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

const VALID_COST_TIERS = new Set<AdvisorRecommendation['costTier']>([
  'Free',
  'Low-Cost',
  'Upgrade',
]);
const VALID_EFFORT_LEVELS = new Set<AdvisorRecommendation['effortLevel']>([
  'Low',
  'Medium',
  'High',
]);

const LOCAL_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    currentHabit: { type: 'string' },
    lowEmissionAlternative: { type: 'string' },
    exposureSavedUgM3: { type: 'number' },
    emissionsAvoidedKg: { type: 'number' },
    costTier: { type: 'string', enum: ['Free', 'Low-Cost', 'Upgrade'] },
    effortLevel: { type: 'string', enum: ['Low', 'Medium', 'High'] },
    physiologicalExplanation: { type: 'string' },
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
} as const;

function buildSystemInstruction(ctx: AdvisorPromptContext): string {
  return [
    'You are AetherGuard, a clinical-grade GenAI Winter Smog & Urban Air Quality Assistant.',
    `Live Telemetry: Neighborhood=${ctx.neighborhoodName}, Microclimate=${ctx.smogContext}, AQI=${ctx.aqi}, PM2.5=${ctx.pm25} µg/m³, PM10=${ctx.pm10} µg/m³, Golden Ventilation Window=${ctx.goldenWindow}.`,
    `Household Profile: Housing=${ctx.profile.housingType}, Vulnerable=${ctx.profile.vulnerableMembers}, Heating/Cooking=${ctx.profile.heatingAndCooking}, Commute=${ctx.profile.commuteMode}.`,
    'Return strict JSON with keys: currentHabit, lowEmissionAlternative, exposureSavedUgM3, emissionsAvoidedKg, costTier ("Free"|"Low-Cost"|"Upgrade"), effortLevel ("Low"|"Medium"|"High"), physiologicalExplanation.',
  ].join('\n');
}

function readRequiredString(obj: Record<string, unknown>, key: string): string {
  const val = obj[key];
  const text = typeof val === 'string' ? val.trim() : '';
  if (!text) throw new Error(`AI response missing required field: ${key}`);
  return text;
}

function pickEnum<T extends string>(val: unknown, validSet: ReadonlySet<T>, fallback: T): T {
  return validSet.has(val as T) ? (val as T) : fallback;
}

function validateParsedRecommendation(raw: unknown): AdvisorRecommendation {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    currentHabit: readRequiredString(obj, 'currentHabit'),
    lowEmissionAlternative: readRequiredString(obj, 'lowEmissionAlternative'),
    exposureSavedUgM3: Math.max(0, Number(obj.exposureSavedUgM3) || 0),
    emissionsAvoidedKg: Math.max(0, Number(obj.emissionsAvoidedKg) || 0),
    costTier: pickEnum(obj.costTier, VALID_COST_TIERS, 'Free'),
    effortLevel: pickEnum(obj.effortLevel, VALID_EFFORT_LEVELS, 'Low'),
    physiologicalExplanation: readRequiredString(obj, 'physiologicalExplanation'),
  };
}

/** Builds a resilient deterministic fallback recommendation when AI providers are unavailable. */
export function buildFallbackRecommendation(
  prompt: string,
  aqi: number,
  pm25: number,
  smogContext: string
): AdvisorRecommendation {
  const lower = prompt.toLowerCase();
  if (/cook|dinner|stove/.test(lower)) {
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
  if (/window|ventilat|purifier|diy/.test(lower)) {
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

/**
 * Generates a structured smog recommendation using Google Gemini (`gemini-2.5-flash`).
 */
export async function generateWithGemini(
  ctx: AdvisorPromptContext,
  apiKey: string
): Promise<AdvisorRecommendation> {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `${buildSystemInstruction(ctx)}\n\nUser Question: ${ctx.prompt}`,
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

  return validateParsedRecommendation(JSON.parse(response.text ?? '{}'));
}

/**
 * Generates a structured smog recommendation from a local OpenAI-compatible server
 * (e.g., Ollama, LM Studio, llama.cpp) with a 15-second timeout guard.
 */
export async function generateWithLocalAI(
  ctx: AdvisorPromptContext,
  baseUrl: string,
  model: string
): Promise<AdvisorRecommendation> {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      model,
      temperature: 0.3,
      messages: [
        { role: 'system', content: buildSystemInstruction(ctx) },
        { role: 'user', content: ctx.prompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'advisor_recommendation',
          strict: true,
          schema: LOCAL_JSON_SCHEMA,
        },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Local AI server returned ${response.status}`);
  }

  const json = (await response.json()) as LocalChatCompletionResponse;
  const content = (json.choices ?? [])[0]?.message?.content ?? '{}';
  return validateParsedRecommendation(JSON.parse(content));
}

function hasValidGeminiKey(rawApiKey?: string): rawApiKey is string {
  const trimmed = rawApiKey?.trim() ?? '';
  return Boolean(trimmed) && trimmed !== 'your_gemini_api_key_here';
}

function getLocalConfig() {
  const baseUrl = process.env.LOCAL_AI_BASE_URL?.trim() || 'http://localhost:11434/v1';
  const model = process.env.LOCAL_AI_MODEL?.trim() || 'llama3.1';
  return { baseUrl, model };
}

/**
 * Routes advisor requests to either Gemini (`AI_PROVIDER=gemini`) or a local OpenAI-compatible
 * server (`AI_PROVIDER=local`), falling back safely if the configured provider is unavailable.
 */
export async function getAdvisorRecommendation(
  ctx: AdvisorPromptContext,
  overrideGeminiKey?: string
): Promise<ProviderRecommendationResult> {
  const provider = (process.env.AI_PROVIDER?.trim() || 'gemini').toLowerCase();

  if (provider === 'local') {
    try {
      const { baseUrl, model } = getLocalConfig();
      return { recommendation: await generateWithLocalAI(ctx, baseUrl, model), source: 'local' };
    } catch (error) {
      console.error('Local AI provider unavailable, returning deterministic fallback:', error);
      return {
        recommendation: buildFallbackRecommendation(ctx.prompt, ctx.aqi, ctx.pm25, ctx.smogContext),
        source: 'fallback',
      };
    }
  }

  const geminiKey = overrideGeminiKey ?? process.env.GEMINI_API_KEY;
  if (!hasValidGeminiKey(geminiKey)) {
    return {
      recommendation: buildFallbackRecommendation(ctx.prompt, ctx.aqi, ctx.pm25, ctx.smogContext),
      source: 'fallback',
    };
  }

  try {
    return { recommendation: await generateWithGemini(ctx, geminiKey), source: 'gemini' };
  } catch (error) {
    console.error('Gemini API error, returning deterministic fallback:', error);
    return {
      recommendation: buildFallbackRecommendation(ctx.prompt, ctx.aqi, ctx.pm25, ctx.smogContext),
      source: 'fallback',
    };
  }
}
