import { FormEvent, memo, useCallback, useEffect, useRef, useState } from 'react';
import type {
  AdvisorConversationItem,
  AdvisorRecommendation,
  HouseholdProfile,
  LiveAqiData,
} from '../../types/aetherguard';
import type { AcceptedSwapItem } from '../../utils/impactCalculator';
import { sanitizePlainText } from '../../utils/sanitize';

interface GenAISmogAdvisorProps {
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
  aqiData: LiveAqiData | null;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  acceptedSwapIds: ReadonlySet<string>;
  onToggleAcceptSwap: (swap: AcceptedSwapItem) => void;
}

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
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<AdvisorConversationItem[]>(INITIAL_HISTORY);
  const [draftProfile, setDraftProfile] = useState<HouseholdProfile>(profile);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const submitPrompt = useCallback(
    async (rawText: string) => {
      const cleanPrompt = sanitizePlainText(rawText);
      if (!cleanPrompt) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setErrorMsg(null);
      setPromptInput('');

      try {
        const res = await fetch('/api/advisor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: cleanPrompt,
            householdProfile: profile,
            liveAqiData: aqiData,
          }),
        });

        if (!res.ok) {
          throw new Error(`Advisor service responded with ${res.status}`);
        }

        const json = (await res.json()) as {
          recommendation: AdvisorRecommendation;
          source: 'gemini' | 'fallback';
          cached?: boolean;
        };

        const rec = json.recommendation;
        const sanitizedRec: AdvisorRecommendation = {
          currentHabit: sanitizePlainText(rec.currentHabit),
          lowEmissionAlternative: sanitizePlainText(rec.lowEmissionAlternative),
          exposureSavedUgM3: Number(rec.exposureSavedUgM3) || 0,
          emissionsAvoidedKg: Number(rec.emissionsAvoidedKg) || 0,
          costTier:
            rec.costTier === 'Free' || rec.costTier === 'Low-Cost' || rec.costTier === 'Upgrade'
              ? rec.costTier
              : 'Free',
          effortLevel:
            rec.effortLevel === 'Low' || rec.effortLevel === 'Medium' || rec.effortLevel === 'High'
              ? rec.effortLevel
              : 'Low',
          physiologicalExplanation: sanitizePlainText(rec.physiologicalExplanation),
        };

        setHistory((prev) => [
          {
            id: `adv-${Date.now()}`,
            prompt: cleanPrompt,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            recommendation: sanitizedRec,
            source: json.source,
            cached: Boolean(json.cached),
          },
          ...prev,
        ]);
      } catch (err) {
        if (controller.signal.aborted) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Could not reach the Gemini Advisor endpoint. Please try again.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [profile, aqiData]
  );

  useEffect(() => {
    if (initialPrompt) {
      void submitPrompt(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, submitPrompt, onClearInitialPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitPrompt(promptInput);
  };

  const openProfileDialog = () => {
    setDraftProfile(profile);
    dialogRef.current?.showModal();
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      housingType: sanitizePlainText(draftProfile.housingType) || profile.housingType,
      vulnerableMembers:
        sanitizePlainText(draftProfile.vulnerableMembers) || profile.vulnerableMembers,
      heatingAndCooking:
        sanitizePlainText(draftProfile.heatingAndCooking) || profile.heatingAndCooking,
      commuteMode: sanitizePlainText(draftProfile.commuteMode) || profile.commuteMode,
    });
    dialogRef.current?.close();
  };

  return (
    <div className="flex flex-col gap-space-lg" data-testid="genai-smog-advisor">
      {/* Household Profile Context Pills */}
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
          <span
            data-testid="profile-pill-housing"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm"
          >
            <span aria-hidden="true">🏢</span>
            <span>{profile.housingType}</span>
          </span>
          <span
            data-testid="profile-pill-vulnerable"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm"
          >
            <span aria-hidden="true">👶</span>
            <span>{profile.vulnerableMembers}</span>
          </span>
          <span
            data-testid="profile-pill-heating"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm"
          >
            <span aria-hidden="true">🔥</span>
            <span>{profile.heatingAndCooking}</span>
          </span>
          <span
            data-testid="profile-pill-commute"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold shadow-sm"
          >
            <span aria-hidden="true">🚇</span>
            <span>{profile.commuteMode}</span>
          </span>

          <button
            type="button"
            data-testid="edit-profile-btn"
            onClick={openProfileDialog}
            className="min-h-[44px] px-4 rounded-full bg-primary-container text-on-primary text-xs font-bold inline-flex items-center gap-1.5 hover:bg-primary transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              edit
            </span>
            <span>Edit Context</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-start">
        <section
          aria-label="Ask GenAI Smog Advisor"
          className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
        >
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
                Powered by Gemini 2.5 Flash · Structured Exposure Analysis
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <label htmlFor="ai-prompt-input" className="text-xs font-semibold text-on-surface">
              Ask about winter smog, heating, commuting, or indoor air
            </label>
            <div className="flex items-center gap-2 bg-surface-container-low p-1.5 rounded-xl border border-outline-variant/60">
              <input
                id="ai-prompt-input"
                data-testid="ai-prompt-input"
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="e.g., Is it safe to run outside at 6 PM?"
                className="flex-1 min-h-[44px] bg-transparent px-2.5 text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none"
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

          <p className="text-[11px] text-on-surface-variant flex items-center gap-1.5 pt-1">
            <span
              className="material-symbols-outlined text-[14px] text-tertiary"
              aria-hidden="true"
            >
              lock
            </span>
            All AI outputs are sanitized and contextualized without transmitting your street
            address.
          </p>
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
              className="bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/50 min-h-[280px] animate-pulse flex flex-col gap-4"
            >
              <div className="h-5 w-52 bg-surface-container-high rounded" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="h-28 bg-surface-container-low rounded-xl" />
                <div className="h-28 bg-surface-container rounded-xl" />
              </div>
              <div className="h-12 bg-surface-container-low rounded-xl" />
            </div>
          )}

          {history.map((item) => {
            const isAdopted = acceptedSwapIds.has(item.id);
            return (
              <article
                key={item.id}
                data-testid="advisor-comparison-card"
                className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 shadow-sm flex flex-col gap-space-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Scenario · {item.timestamp} {item.cached ? '· Cached' : ''}
                    </span>
                    <h3 className="font-display font-bold text-base text-on-surface">
                      {item.prompt}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-bold">
                      {item.source === 'gemini' ? 'Gemini 2.5 Flash' : 'Calibrated Advisory'}
                    </span>
                    <button
                      type="button"
                      data-testid={`adopt-swap-${item.id}`}
                      aria-pressed={isAdopted}
                      onClick={() =>
                        onToggleAcceptSwap({
                          id: item.id,
                          title: item.prompt,
                          exposureSavedUgM3: item.recommendation.exposureSavedUgM3,
                          emissionsAvoidedKg: item.recommendation.emissionsAvoidedKg,
                        })
                      }
                      className={`min-h-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors ${
                        isAdopted
                          ? 'bg-tertiary text-on-tertiary'
                          : 'bg-surface-container text-primary hover:bg-surface-container-high'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        {isAdopted ? 'check_circle' : 'add_task'}
                      </span>
                      <span>{isAdopted ? 'Adopted' : 'Adopt Swap'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-error">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          close
                        </span>
                        Current Habit
                      </span>
                      <span>Higher Exposure</span>
                    </div>
                    <p className="text-sm text-on-surface leading-snug">
                      {item.recommendation.currentHabit}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-surface-container border-2 border-primary-container/60 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-bold text-primary">
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          check_circle
                        </span>
                        Low-Emission Alternative
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary text-[10px]">
                        Recommended
                      </span>
                    </div>
                    <p className="text-sm font-medium text-on-surface leading-snug">
                      {item.recommendation.lowEmissionAlternative}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="p-2.5 rounded-lg bg-surface-container-low text-center">
                    <span className="block text-[11px] text-on-surface-variant font-medium">
                      Exposure Saved
                    </span>
                    <span className="text-sm font-bold text-tertiary tabular-nums">
                      -{item.recommendation.exposureSavedUgM3} µg/m³
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-low text-center">
                    <span className="block text-[11px] text-on-surface-variant font-medium">
                      Emissions Avoided
                    </span>
                    <span className="text-sm font-bold text-primary tabular-nums">
                      {item.recommendation.emissionsAvoidedKg} kg CO₂e
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-low text-center">
                    <span className="block text-[11px] text-on-surface-variant font-medium">
                      Cost Tier
                    </span>
                    <span className="text-sm font-bold text-on-surface">
                      {item.recommendation.costTier}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-surface-container-low text-center">
                    <span className="block text-[11px] text-on-surface-variant font-medium">
                      Effort Level
                    </span>
                    <span className="text-sm font-bold text-on-surface">
                      {item.recommendation.effortLevel}
                    </span>
                  </div>
                </div>

                <details className="group rounded-xl bg-surface-container-low">
                  <summary className="min-h-[44px] px-3.5 py-2.5 flex items-center justify-between cursor-pointer text-xs font-bold text-on-surface select-none">
                    <span className="flex items-center gap-1.5 text-on-surface-variant group-open:text-primary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        science
                      </span>
                      Why This Matters (Physiological &amp; Atmospheric Science)
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-outline transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </summary>
                  <div className="px-3.5 pb-3.5 pt-1 text-xs text-on-surface-variant leading-relaxed">
                    {item.recommendation.physiologicalExplanation}
                  </div>
                </details>
              </article>
            );
          })}
        </section>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="profile-dialog-title"
        className="rounded-2xl p-6 max-w-md w-[92vw] bg-surface-container-lowest text-on-surface shadow-xl backdrop:bg-on-surface/40"
      >
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 id="profile-dialog-title" className="font-display font-bold text-lg">
              Edit Household Context
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close household context dialog"
              className="min-h-[44px] min-w-[44px] rounded-full hover:bg-surface-container flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prof-housing" className="text-xs font-semibold">
              Housing Type
            </label>
            <input
              id="prof-housing"
              type="text"
              required
              value={draftProfile.housingType}
              onChange={(e) => setDraftProfile((p) => ({ ...p, housingType: e.target.value }))}
              className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prof-vuln" className="text-xs font-semibold">
              Vulnerable Members
            </label>
            <input
              id="prof-vuln"
              type="text"
              required
              value={draftProfile.vulnerableMembers}
              onChange={(e) =>
                setDraftProfile((p) => ({ ...p, vulnerableMembers: e.target.value }))
              }
              className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prof-heat" className="text-xs font-semibold">
              Heating &amp; Cooking
            </label>
            <input
              id="prof-heat"
              type="text"
              required
              value={draftProfile.heatingAndCooking}
              onChange={(e) =>
                setDraftProfile((p) => ({ ...p, heatingAndCooking: e.target.value }))
              }
              className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="prof-commute" className="text-xs font-semibold">
              Commute Mode
            </label>
            <input
              id="prof-commute"
              type="text"
              required
              value={draftProfile.commuteMode}
              onChange={(e) => setDraftProfile((p) => ({ ...p, commuteMode: e.target.value }))}
              className="min-h-[44px] px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-[44px] px-4 rounded-lg bg-surface-container text-on-surface text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-lg bg-primary text-on-primary text-sm font-semibold"
            >
              Save Context
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
});
