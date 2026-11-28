import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '64kb' }));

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
    inversionActive?: unknown;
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

function sanitizeInputString(value: unknown, maxLen = 400): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function buildFallbackRecommendation(
  prompt: string,
  aqi: number,
  pm25: number
): AdvisorStructuredResponse {
  const lower = prompt.toLowerCase();

  if (lower.includes('cook') || lower.includes('dinner') || lower.includes('stove')) {
    return {
      currentHabit: `High-heat searing on an unvented gas stove during AQI ${aqi} inversion`,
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

  if (lower.includes('window') || lower.includes('ventilat') || lower.includes('purifier') || lower.includes('diy')) {
    return {
      currentHabit: `Keeping street-facing windows cracked during morning inversion (${pm25} µg/m³ PM2.5)`,
      lowEmissionAlternative:
        'Seal perimeter drafts now; run a 4-filter MERV-13 Corsi-Rosenthal box and flush cross-ventilation only during 14:00–15:30',
      exposureSavedUgM3: 54,
      emissionsAvoidedKg: 0.8,
      costTier: 'Low-Cost',
      effortLevel: 'Low',
      physiologicalExplanation:
        'Thermal inversions trap cold dense air and combustion aerosols near street level until afternoon solar mixing lifts the boundary layer, dropping outdoor PM2.5 by over 45%.',
    };
  }

  return {
    currentHabit: `Outdoor transit or vigorous exercise during peak winter inversion (AQI ${aqi})`,
    lowEmissionAlternative:
      'Shift to Electric Bus / Metro Express for peak hours and reschedule outdoor walks to the 14:00–15:30 dispersion valley',
    exposureSavedUgM3: Math.max(24, Math.round(pm25 * 0.55)),
    emissionsAvoidedKg: 4.2,
    costTier: 'Free',
    effortLevel: 'Low',
    physiologicalExplanation:
      'Fine particulate matter (PM2.5 ≤ 2.5 µm) bypasses nasal cilia and crosses alveolar membranes into systemic circulation. Lowering minute ventilation during peak AQI cuts inhaled dose dramatically.',
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/advisor', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as AdvisorRequestBody;
  const prompt = sanitizeInputString(body.prompt, 500);

  if (!prompt) {
    res.status(400).json({ error: 'A non-empty prompt is required.' });
    return;
  }

  const housingType = sanitizeInputString(body.householdProfile?.housingType, 120) || 'Apartment';
  const vulnerableMembers =
    sanitizeInputString(body.householdProfile?.vulnerableMembers, 120) || 'General household';
  const heatingAndCooking =
    sanitizeInputString(body.householdProfile?.heatingAndCooking, 120) || 'Gas stove & radiator';
  const commuteMode =
    sanitizeInputString(body.householdProfile?.commuteMode, 120) || 'Public transit';

  const aqi = Number(body.liveAqiData?.aqi) || 168;
  const pm25 = Number(body.liveAqiData?.pm25) || 88.4;
  const pm10 = Number(body.liveAqiData?.pm10) || 142;
  const neighborhoodName =
    sanitizeInputString(body.liveAqiData?.neighborhoodName, 120) || 'Downtown Metro';
  const goldenWindow =
    sanitizeInputString(body.liveAqiData?.goldenWindow, 60) || '14:00 – 15:30';

  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const fallback = buildFallbackRecommendation(prompt, aqi, pm25);
    res.json({ recommendation: fallback, source: 'fallback' });
    return;
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const systemContext = [
      'You are AetherGuard, a clinical-grade GenAI Winter Smog & Urban Air Quality Assistant.',
      `Live Telemetry: Neighborhood=${neighborhoodName}, AQI=${aqi}, PM2.5=${pm25} µg/m³, PM10=${pm10} µg/m³, Golden Ventilation Window=${goldenWindow}.`,
      `Household Profile: Housing=${housingType}, Vulnerable=${vulnerableMembers}, Heating/Cooking=${heatingAndCooking}, Commute=${commuteMode}.`,
      'Return a practical, empathetic, evidence-based Current Habit vs Low-Emission Alternative comparison tailored to the user question and household profile.',
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `${systemContext}\n\nUser Question: ${prompt}`,
      config: {
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: Type.OBJECT,
          properties: {
            currentHabit: {
              type: Type.STRING,
              description: 'The current high-exposure or high-emission habit.',
            },
            lowEmissionAlternative: {
              type: Type.STRING,
              description: 'Specific, actionable low-emission and low-exposure alternative.',
            },
            exposureSavedUgM3: {
              type: Type.NUMBER,
              description: 'Estimated PM2.5 exposure reduction in µg/m³.',
            },
            emissionsAvoidedKg: {
              type: Type.NUMBER,
              description: 'Estimated CO2e emissions avoided in kg.',
            },
            costTier: {
              type: Type.STRING,
              enum: ['Free', 'Low-Cost', 'Upgrade'],
              description: 'Cost category for the recommended swap.',
            },
            effortLevel: {
              type: Type.STRING,
              enum: ['Low', 'Medium', 'High'],
              description: 'Effort required to adopt the swap.',
            },
            physiologicalExplanation: {
              type: Type.STRING,
              description:
                'Clear physiological & atmospheric explanation of why this protects respiratory health.',
            },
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
    res.json({ recommendation: parsed, source: 'gemini' });
  } catch (error) {
    console.error('Gemini API error, returning deterministic fallback:', error);
    const fallback = buildFallbackRecommendation(prompt, aqi, pm25);
    res.json({ recommendation: fallback, source: 'fallback' });
  }
});

app.listen(PORT, () => {
  console.log(`AetherGuard API server listening on http://localhost:${PORT}`);
});
