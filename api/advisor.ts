import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';

interface AdvisorRequestBody {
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
    goldenWindow?: unknown;
  };
}

interface AdvisorStructuredResponse {
  currentHabit: string;
  lowEmissionAlternative: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
  costTier: 'Free' | 'Low-Cost' | 'Upgrade';
  effortLevel: 'Low' | 'Medium' | 'High';
  physiologicalExplanation: string;
}

interface CacheEntry {
  recommendation: AdvisorStructuredResponse;
  source: 'gemini' | 'fallback';
  expiresAt: number;
}

const ADVISOR_CACHE_TTL_MS = 10 * 60 * 1000;
const advisorCache = new Map<string, CacheEntry>();

function sanitizeInputString(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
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

function buildFallbackRecommendation(
  prompt: string,
  aqi: number,
  pm25: number,
  smogContext: string
): AdvisorStructuredResponse {
  const lower = prompt.toLowerCase();

  if (lower.includes('cook') || lower.includes('dinner') || lower.includes('stove')) {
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

  if (
    lower.includes('window') ||
    lower.includes('ventilat') ||
    lower.includes('purifier') ||
    lower.includes('diy')
  ) {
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

export async function POST(request: Request): Promise<Response> {
  let body: AdvisorRequestBody;
  try {
    body = (await request.json()) as AdvisorRequestBody;
  } catch {
    return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const prompt = sanitizeInputString(body.prompt, 500);
  if (!prompt || prompt.length < 3) {
    return Response.json(
      { error: 'Prompt must be between 3 and 500 characters.' },
      { status: 400 }
    );
  }

  const profile = {
    housingType: sanitizeInputString(body.householdProfile?.housingType, 120) || 'Apartment',
    vulnerableMembers:
      sanitizeInputString(body.householdProfile?.vulnerableMembers, 120) || 'General household',
    heatingAndCooking:
      sanitizeInputString(body.householdProfile?.heatingAndCooking, 120) || 'Gas stove & radiator',
    commuteMode: sanitizeInputString(body.householdProfile?.commuteMode, 120) || 'Public transit',
  };

  const aqi = Math.min(500, Math.max(0, Number(body.liveAqiData?.aqi) || 168));
  const pm25 = Math.min(1000, Math.max(0, Number(body.liveAqiData?.pm25) || 88.4));
  const pm10 = Math.min(1000, Math.max(0, Number(body.liveAqiData?.pm10) || 142));
  const neighborhoodName =
    sanitizeInputString(body.liveAqiData?.neighborhoodName, 120) || 'Downtown Metro';
  const smogContext =
    sanitizeInputString(body.liveAqiData?.smogContext, 160) || 'Winter thermal inversion smog';
  const goldenWindow = sanitizeInputString(body.liveAqiData?.goldenWindow, 60) || '14:00 – 15:30';

  const cacheKey = buildCacheKey(prompt, profile, neighborhoodName, aqi);
  const cached = advisorCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return Response.json({
      recommendation: cached.recommendation,
      source: cached.source,
      cached: true,
    });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const fallback = buildFallbackRecommendation(prompt, aqi, pm25, smogContext);
    advisorCache.set(cacheKey, {
      recommendation: fallback,
      source: 'fallback',
      expiresAt: Date.now() + ADVISOR_CACHE_TTL_MS,
    });
    return Response.json({ recommendation: fallback, source: 'fallback', cached: false });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const systemContext = [
      'You are AetherGuard, a clinical-grade GenAI Winter Smog & Urban Air Quality Assistant.',
      `Live Telemetry: Neighborhood=${neighborhoodName}, Microclimate=${smogContext}, AQI=${aqi}, PM2.5=${pm25} µg/m³, PM10=${pm10} µg/m³, Golden Ventilation Window=${goldenWindow}.`,
      `Household Profile: Housing=${profile.housingType}, Vulnerable=${profile.vulnerableMembers}, Heating/Cooking=${profile.heatingAndCooking}, Commute=${profile.commuteMode}.`,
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

    const parsed = JSON.parse(response.text ?? '{}') as AdvisorStructuredResponse;
    advisorCache.set(cacheKey, {
      recommendation: parsed,
      source: 'gemini',
      expiresAt: Date.now() + ADVISOR_CACHE_TTL_MS,
    });
    return Response.json({ recommendation: parsed, source: 'gemini', cached: false });
  } catch (error) {
    console.error('Gemini API error on Vercel Function:', error);
    const fallback = buildFallbackRecommendation(prompt, aqi, pm25, smogContext);
    return Response.json({ recommendation: fallback, source: 'fallback', cached: false });
  }
}
