import { FormEvent, memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSpeechAssistant } from '../../hooks/useSpeechAssistant';
import type {
  AdvisorConversationItem,
  AdvisorRecommendation,
  HouseholdProfile,
  LiveAqiData,
} from '../../types/aetherguard';
import { postJson } from '../../utils/apiClient';
import type { AcceptedSwapItem } from '../../utils/impactCalculator';
import { sanitizePlainText } from '../../utils/sanitize';
import { ProfileDialog } from './ProfileDialog';
import { RecommendationCard } from './RecommendationCard';

interface GenAISmogAdvisorProps {
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
  aqiData: LiveAqiData | null;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  acceptedSwapIds: ReadonlySet<string>;
  onToggleAcceptSwap: (swap: AcceptedSwapItem) => void;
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

const QUICK_CHIPS = [
  { icon: '🌬️', text: 'Best window to open windows today?' },
  { icon: '📦', text: 'Low-cost DIY air purifier guide' },
  { icon: '🍳', text: 'Zero-smoke cooking swaps' },
  { icon: '🧒', text: 'Kids outdoor recess safety threshold' },
];

const INITIAL_HISTORY: AdvisorConversationItem[] = [
  {
    id: 'seed-1',
    prompt: "What's our family's safest plan for school pickup today?",
    timestamp: '2:14 PM',
    source: 'fallback',
    recommendation: {
      currentHabit: 'Walking 20 mins home at 3:30 PM along main arterial road (PM2.5: 72 µg/m³)',
      lowEmissionAlternative:
        'Switch to Electric Bus Route 14 or delay outdoor walk until 4:15 PM sea-breeze mixing',
      exposureSavedUgM3: 42,
      emissionsAvoidedKg: 2.1,
      costTier: 'Low-Cost',
      effortLevel: 'Low',
      physiologicalExplanation:
        'During thermal inversions, particulate matter concentrates in the lowest 2 meters of air. Children breathe 50% more air per pound of body weight than adults, driving fine particles deeper into developing bronchioles.',
    },
  },
];

function sanitizeRecommendation(rec: AdvisorRecommendation): AdvisorRecommendation {
  return {
    currentHabit: sanitizePlainText(rec.currentHabit),
    lowEmissionAlternative: sanitizePlainText(rec.lowEmissionAlternative),
    exposureSavedUgM3: Number(rec.exposureSavedUgM3) || 0,
    emissionsAvoidedKg: Number(rec.emissionsAvoidedKg) || 0,
    costTier: VALID_COST_TIERS.has(rec.costTier) ? rec.costTier : 'Free',
    effortLevel: VALID_EFFORT_LEVELS.has(rec.effortLevel) ? rec.effortLevel : 'Low',
    physiologicalExplanation: sanitizePlainText(rec.physiologicalExplanation),
  };
}

function buildSpeechSummary(rec: AdvisorRecommendation): string {
  return `Recommended swap: ${rec.lowEmissionAlternative}. This saves ${rec.exposureSavedUgM3} micrograms per cubic meter of PM2.5 exposure. ${rec.physiologicalExplanation}`;
}

function HouseholdContextHeader({
  profile,
  aqiData,
  onEdit,
}: {
  profile: HouseholdProfile;
  aqiData: LiveAqiData | null;
  onEdit: () => void;
}) {
  const pills = [
    { id: 'housing', icon: '🏢', label: profile.housingType },
    { id: 'vulnerable', icon: '👶', label: profile.vulnerableMembers },
    { id: 'heating', icon: '🔥', label: profile.heatingAndCooking },
    { id: 'commute', icon: '🚇', label: profile.commuteMode },
  ];

  return (
    <section aria-label="Household Environmental Profile" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-lg font-bold text-on-surface flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
            tune
          </span>
          Active Household Context
        </h1>
        <span className="text-xs text-tertiary font-bold flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
          {aqiData?.neighborhoodName ?? 'Downtown Metro'} · AQI {aqiData?.aqi ?? 168} (
          {aqiData?.smogContext ?? 'Winter inversion'})
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pills.map((pill) => (
          <span
            key={pill.id}
            data-testid={`profile-pill-${pill.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm"
          >
            <span aria-hidden="true">{pill.icon}</span>
            <span>{pill.label}</span>
          </span>
        ))}
        <button
          type="button"
          data-testid="edit-profile-btn"
          onClick={onEdit}
          className="min-h-[44px] px-4 rounded-full bg-primary-container text-on-primary text-xs font-bold inline-flex items-center gap-1.5 hover:bg-primary transition-colors shadow-sm"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            edit
          </span>
          <span>Edit Context</span>
        </button>
      </div>
    </section>
  );
}

function VoiceDictationButton({
  isSupported,
  isListening,
  onStart,
  onStop,
}: {
  isSupported: boolean;
  isListening: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  const titleText = !isSupported
    ? 'Voice dictation is not supported in this browser'
    : isListening
      ? 'Stop voice dictation'
      : 'Dictate question';
  const btnTone = isListening
    ? 'bg-error text-on-error'
    : 'text-on-surface-variant hover:text-primary hover:bg-surface-container-high';

  return (
    <button
      type="button"
      data-testid="voice-input-btn"
      disabled={!isSupported}
      aria-label="Dictate air quality question"
      aria-pressed={isListening}
      title={titleText}
      onClick={isListening ? onStop : onStart}
      className={`min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center transition-colors disabled:opacity-40 ${btnTone}`}
    >
      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
        {isListening ? 'mic_off' : 'mic'}
      </span>
    </button>
  );
}

function AutoSpeakToggle({
  supported,
  enabled,
  onToggle,
}: {
  supported: boolean;
  enabled: boolean;
  onToggle: () => void;
}) {
  if (!supported) return null;
  const tone = enabled
    ? 'bg-primary text-on-primary'
    : 'bg-surface-container text-on-surface-variant';
  return (
    <button
      type="button"
      data-testid="auto-speak-toggle"
      aria-pressed={enabled}
      onClick={onToggle}
      className={`min-h-[44px] px-3 rounded-full text-xs font-semibold flex items-center gap-1 transition-colors ${tone}`}
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        record_voice_over
      </span>
      <span>Auto-Speak</span>
    </button>
  );
}

/**
 * GenAI Smog & Lifestyle Advisor panel integrating Gemini / local LLM structured JSON swaps
 * and browser-native Web Speech dictation & read-aloud accessibility.
 */
export const GenAISmogAdvisor = memo(function GenAISmogAdvisor({
  profile,
  onUpdateProfile,
  aqiData,
  initialPrompt,
  onClearInitialPrompt,
  acceptedSwapIds,
  onToggleAcceptSwap,
}: GenAISmogAdvisorProps) {
  const [promptInput, setPromptInput] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<AdvisorConversationItem[]>(INITIAL_HISTORY);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const speech = useSpeechAssistant(useCallback((text: string) => setPromptInput(text), []));
  const { isSpeaking, speakingId, speak, cancelSpeech } = speech;

  useEffect(() => () => abortRef.current?.abort(), []);

  const submitPrompt = useCallback(
    async (rawText: string) => {
      const cleanPrompt = sanitizePlainText(rawText);
      if (!cleanPrompt) return;

      abortRef.current?.abort();
      cancelSpeech();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      setPromptInput('');

      try {
        const json = await postJson<{
          recommendation: AdvisorRecommendation;
          source: 'gemini' | 'local' | 'fallback';
          cached?: boolean;
        }>(
          '/api/advisor',
          { prompt: cleanPrompt, householdProfile: profile, liveAqiData: aqiData },
          { signal: controller.signal }
        );

        const sanitized = sanitizeRecommendation(json.recommendation);
        const newItem: AdvisorConversationItem = {
          id: `adv-${Date.now()}`,
          prompt: cleanPrompt,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          recommendation: sanitized,
          source: json.source,
          cached: Boolean(json.cached),
        };
        setHistory((prev) => [newItem, ...prev]);
        if (autoSpeak) speak(buildSpeechSummary(sanitized), newItem.id);
      } catch (err) {
        if (!controller.signal.aborted) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI Advisor.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [profile, aqiData, autoSpeak, cancelSpeech, speak]
  );

  useEffect(() => {
    if (!initialPrompt) return;
    const timer = window.setTimeout(() => {
      void submitPrompt(initialPrompt);
      onClearInitialPrompt?.();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialPrompt, submitPrompt, onClearInitialPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(promptInput);
  };

  const handleToggleSpeak = useCallback(
    (item: AdvisorConversationItem) => {
      if (isSpeaking && speakingId === item.id) {
        cancelSpeech();
        return;
      }
      speak(buildSpeechSummary(item.recommendation), item.id);
    },
    [isSpeaking, speakingId, cancelSpeech, speak]
  );

  return (
    <div className="flex flex-col gap-space-lg" data-testid="genai-smog-advisor">
      <HouseholdContextHeader
        profile={profile}
        aqiData={aqiData}
        onEdit={() => dialogRef.current?.showModal()}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
        <section
          aria-label="Ask GenAI Smog Advisor"
          className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-tertiary-container text-on-tertiary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  auto_awesome
                </span>
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-on-surface">
                  AetherGuard Copilot
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Structured Exposure Analysis · Voice Enabled
                </p>
              </div>
            </div>
            <AutoSpeakToggle
              supported={speech.isTtsSupported}
              enabled={autoSpeak}
              onToggle={() => setAutoSpeak((v) => !v)}
            />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="ai-prompt-input" className="text-xs font-semibold text-on-surface">
                Ask about winter smog, heating, commuting, or indoor air
              </label>
              {speech.isListening && (
                <span
                  role="status"
                  data-testid="voice-listening-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-bold"
                >
                  <span
                    className="w-2 h-2 rounded-full bg-error animate-pulse"
                    aria-hidden="true"
                  />
                  Listening...
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant/60">
              <VoiceDictationButton
                isSupported={speech.isSttSupported}
                isListening={speech.isListening}
                onStart={speech.startListening}
                onStop={speech.stopListening}
              />
              <input
                id="ai-prompt-input"
                data-testid="ai-prompt-input"
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="e.g., Is it safe to run outside at 6 PM?"
                className="flex-1 min-h-[44px] bg-transparent px-2 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
              />
              <button
                type="submit"
                data-testid="send-prompt-btn"
                disabled={loading || !promptInput.trim()}
                aria-label="Submit question to AI Advisor"
                className="min-h-[44px] min-w-[44px] px-4 rounded-lg bg-primary text-on-primary font-semibold text-sm flex items-center justify-center gap-1.5 disabled:opacity-50 hover:bg-primary-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_upward
                </span>
                <span className="hidden sm:inline">Ask</span>
              </button>
            </div>
            {speech.speechError && (
              <p role="alert" className="text-xs text-error font-medium">
                {speech.speechError}
              </p>
            )}
          </form>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-on-surface flex items-center gap-1">
              <span
                className="material-symbols-outlined text-[16px] text-primary"
                aria-hidden="true"
              >
                bolt
              </span>
              One-Tap Scenarios
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip.text}
                  type="button"
                  data-testid="quick-action-chip"
                  onClick={() => void submitPrompt(chip.text)}
                  className="min-h-[48px] p-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high text-left text-xs font-semibold text-on-surface flex items-center gap-2.5 transition-colors"
                >
                  <span className="text-base shrink-0" aria-hidden="true">
                    {chip.icon}
                  </span>
                  <span>{chip.text}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-label="AI Habit vs Low-Emission Alternative Recommendations"
          aria-live="polite"
          data-testid="advisor-response-region"
          className="lg:col-span-7 flex flex-col gap-space-md"
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-error-container text-on-error-container text-sm font-medium"
            >
              {errorMsg}
            </div>
          )}
          {loading && (
            <div
              data-testid="advisor-skeleton"
              className="bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/50 min-h-[280px] animate-pulse"
            />
          )}
          {history.map((item) => (
            <RecommendationCard
              key={item.id}
              item={item}
              isAdopted={acceptedSwapIds.has(item.id)}
              onToggleAcceptSwap={onToggleAcceptSwap}
              isTtsSupported={speech.isTtsSupported}
              isSpeakingThis={isSpeaking && speakingId === item.id}
              onToggleSpeak={handleToggleSpeak}
            />
          ))}
        </section>
      </div>

      <ProfileDialog dialogRef={dialogRef} profile={profile} onSave={onUpdateProfile} />
    </div>
  );
});
