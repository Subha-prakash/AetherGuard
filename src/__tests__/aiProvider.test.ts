import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAdvisorRecommendation, type AdvisorPromptContext } from '../../server/aiProvider';

const mockGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  Type: { OBJECT: 'OBJECT', STRING: 'STRING', NUMBER: 'NUMBER' },
  GoogleGenAI: class {
    models = {
      generateContent: mockGenerateContent,
    };
  },
}));

const SAMPLE_CONTEXT: AdvisorPromptContext = {
  prompt: 'Best commute plan for winter smog?',
  aqi: 168,
  pm25: 88.4,
  pm10: 142,
  neighborhoodName: 'Downtown Metro',
  smogContext: 'Indo-Gangetic Plain winter thermal inversion',
  goldenWindow: '14:00 – 15:30',
  profile: {
    housingType: '3rd Floor Apartment',
    vulnerableMembers: '2 Kids (4 & 7, Mild Asthma)',
    heatingAndCooking: 'Gas Stove & Radiators',
    commuteMode: 'Public Transit Commuter',
  },
};

describe('aiProvider dual-provider routing', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('routes to Gemini when AI_PROVIDER=gemini', async () => {
    vi.stubEnv('AI_PROVIDER', 'gemini');
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        currentHabit: 'Walking along arterial road during peak inversion',
        lowEmissionAlternative: 'Take Metro Express Line 2',
        exposureSavedUgM3: 48,
        emissionsAvoidedKg: 2.6,
        costTier: 'Low-Cost',
        effortLevel: 'Low',
        physiologicalExplanation: 'Reduces alveolar PM2.5 deposition.',
      }),
    });

    const result = await getAdvisorRecommendation(SAMPLE_CONTEXT, 'test-gemini-key');
    expect(result.source).toBe('gemini');
    expect(result.recommendation.lowEmissionAlternative).toBe('Take Metro Express Line 2');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });

  it('routes to local OpenAI-compatible server when AI_PROVIDER=local', async () => {
    vi.stubEnv('AI_PROVIDER', 'local');
    vi.stubEnv('LOCAL_AI_BASE_URL', 'http://localhost:11434/v1');
    vi.stubEnv('LOCAL_AI_MODEL', 'llama3.1');

    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                currentHabit: 'Gas stove searing without hood',
                lowEmissionAlternative: 'Use rear burner with lid and range hood',
                exposureSavedUgM3: 65,
                emissionsAvoidedKg: 1.2,
                costTier: 'Free',
                effortLevel: 'Low',
                physiologicalExplanation: 'Lowers indoor NO2 and ultrafine PM2.5.',
              }),
            },
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await getAdvisorRecommendation(SAMPLE_CONTEXT);
    expect(result.source).toBe('local');
    expect(result.recommendation.exposureSavedUgM3).toBe(65);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:11434/v1/chat/completions',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('falls back gracefully when local AI endpoint is unreachable or times out', async () => {
    vi.stubEnv('AI_PROVIDER', 'local');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('ECONNREFUSED')));

    const result = await getAdvisorRecommendation(SAMPLE_CONTEXT);
    expect(result.source).toBe('fallback');
    expect(result.recommendation.exposureSavedUgM3).toBeGreaterThan(0);
    expect(result.recommendation.physiologicalExplanation.length).toBeGreaterThan(10);

    consoleSpy.mockRestore();
  });
});
