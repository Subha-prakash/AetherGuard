import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAdvisorCache,
  getAdvisorCacheSize,
  resolveAdvisorRequest,
  sanitizeInputString,
} from '../../server/advisorService';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  Type: { OBJECT: 'OBJECT', STRING: 'STRING', NUMBER: 'NUMBER' },
  GoogleGenAI: class {
    models = {
      generateContent: mockGenerateContent,
    };
  },
}));

describe('advisorService validation, fallback, and caching', () => {
  beforeEach(() => {
    clearAdvisorCache();
  });

  it('rejects missing or too-short prompts with status 400', async () => {
    const empty = await resolveAdvisorRequest({ prompt: '  ' });
    expect(empty.status).toBe(400);

    const short = await resolveAdvisorRequest({ prompt: 'hi' });
    expect(short.status).toBe(400);
  });

  it('sanitizes angle brackets and caps string lengths', () => {
    expect(sanitizeInputString('  <script>hello</script>  ', 20)).toBe('scripthello/script');
    expect(sanitizeInputString(12345)).toBe('');
  });

  it('returns cooking, ventilation, and commute fallback recommendations and caches hits', async () => {
    const cooking = await resolveAdvisorRequest({
      prompt: 'Zero-smoke cooking swaps for dinner',
      liveAqiData: { aqi: 180, pm25: 90, neighborhoodName: 'Downtown Metro' },
    });
    expect(cooking.status).toBe(200);
    if ('recommendation' in cooking.body) {
      expect(cooking.body.source).toBe('fallback');
      expect(cooking.body.cached).toBe(false);
      expect(cooking.body.recommendation.exposureSavedUgM3).toBe(82);
    }

    const cachedHit = await resolveAdvisorRequest({
      prompt: 'Zero-smoke cooking swaps for dinner',
      liveAqiData: { aqi: 180, pm25: 90, neighborhoodName: 'Downtown Metro' },
    });
    if ('recommendation' in cachedHit.body) {
      expect(cachedHit.body.cached).toBe(true);
    }
    expect(getAdvisorCacheSize()).toBe(1);

    const windowRes = await resolveAdvisorRequest({ prompt: 'Best window to ventilate?' });
    if ('recommendation' in windowRes.body) {
      expect(windowRes.body.recommendation.costTier).toBe('Low-Cost');
    }

    const transitRes = await resolveAdvisorRequest({ prompt: 'Should I walk outside today?' });
    if ('recommendation' in transitRes.body) {
      expect(transitRes.body.recommendation.emissionsAvoidedKg).toBe(4.2);
    }
  });

  it('calls Gemini SDK when valid API key is provided and falls back on malformed JSON or errors', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        currentHabit: 'Idling car in winter',
        lowEmissionAlternative: 'Take Metro Line 2',
        exposureSavedUgM3: 35,
        emissionsAvoidedKg: 3.1,
        costTier: 'Free',
        effortLevel: 'Low',
        physiologicalExplanation: 'Lowers fine particulate inhalation.',
      }),
    });

    const geminiRes = await resolveAdvisorRequest(
      { prompt: 'Commute advice for winter smog' },
      'real-api-key'
    );
    expect(geminiRes.status).toBe(200);
    if ('recommendation' in geminiRes.body) {
      expect(geminiRes.body.source).toBe('gemini');
      expect(geminiRes.body.recommendation.currentHabit).toBe('Idling car in winter');
    }

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockGenerateContent.mockResolvedValueOnce({ text: '{malformed-json' });

    const errorFallback = await resolveAdvisorRequest(
      { prompt: 'Different winter prompt for malformed test' },
      'real-api-key'
    );
    expect(errorFallback.status).toBe(200);
    if ('recommendation' in errorFallback.body) {
      expect(errorFallback.body.source).toBe('fallback');
    }
    consoleSpy.mockRestore();
  });
});
