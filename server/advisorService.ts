import crypto from 'node:crypto';
import {
  buildFallbackRecommendation,
  getAdvisorRecommendation,
  type AdvisorPromptContext,
  type AdvisorRecommendation,
} from './aiProvider';

export { buildFallbackRecommendation };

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

/** Envelope returned by `/api/advisor`. */
export interface AdvisorServiceResult {
  status: number;
  body:
    | { error: string }
    | {
        recommendation: AdvisorRecommendation;
        source: 'gemini' | 'local' | 'fallback';
        cached: boolean;
      };
}

interface CacheEntry {
  recommendation: AdvisorRecommendation;
  source: 'gemini' | 'local' | 'fallback';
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

function parseNormalizedContext(prompt: string, body: AdvisorRequestBody): AdvisorPromptContext {
  const live = body.liveAqiData ?? {};
  return {
    prompt,
    profile: parseProfile(body.householdProfile),
    aqi: clampMetric(live.aqi, 168, 500),
    pm25: clampMetric(live.pm25, 88.4, 1000),
    pm10: clampMetric(live.pm10, 142, 1000),
    neighborhoodName: pickText(live.neighborhoodName, 120, 'Downtown Metro'),
    smogContext: pickText(live.smogContext, 160, 'Winter thermal inversion smog'),
    goldenWindow: pickText(live.goldenWindow, 60, '14:00 – 15:30'),
  };
}

function buildCacheKey(ctx: AdvisorPromptContext): string {
  const provider = (process.env.AI_PROVIDER?.trim() || 'gemini').toLowerCase();
  const payload = JSON.stringify({
    provider,
    prompt: ctx.prompt.toLowerCase(),
    profile: ctx.profile,
    neighborhoodName: ctx.neighborhoodName.toLowerCase(),
    aqiBucket: Math.round(ctx.aqi / 10) * 10,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function readCachedAdvisor(cacheKey: string): AdvisorServiceResult | null {
  const cached = advisorCache.get(cacheKey);
  if (!cached || cached.expiresAt <= Date.now()) return null;
  return {
    status: 200,
    body: { recommendation: cached.recommendation, source: cached.source, cached: true },
  };
}

/**
 * Validates, caches, and resolves an advisor request via the active AI provider
 * (`AI_PROVIDER=gemini` or `AI_PROVIDER=local`).
 */
export async function resolveAdvisorRequest(
  rawBody: unknown,
  rawApiKey?: string
): Promise<AdvisorServiceResult> {
  const body = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as AdvisorRequestBody;
  const prompt = sanitizeInputString(body.prompt, 500);

  if (prompt.length < 3 || prompt.length > 300) {
    return { status: 400, body: { error: 'Prompt must be between 3 and 300 characters.' } };
  }

  const ctx = parseNormalizedContext(prompt, body);
  const cacheKey = buildCacheKey(ctx);
  const cached = readCachedAdvisor(cacheKey);
  if (cached) return cached;

  const result = await getAdvisorRecommendation(ctx, rawApiKey);
  if (result.source !== 'fallback' || !rawApiKey) {
    advisorCache.set(cacheKey, {
      recommendation: result.recommendation,
      source: result.source,
      expiresAt: Date.now() + ADVISOR_CACHE_TTL_MS,
    });
  }

  return {
    status: 200,
    body: {
      recommendation: result.recommendation,
      source: result.source,
      cached: false,
    },
  };
}
