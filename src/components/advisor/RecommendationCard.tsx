import { memo } from 'react';
import type { AdvisorConversationItem } from '../../types/aetherguard';
import type { AcceptedSwapItem } from '../../utils/impactCalculator';

interface RecommendationCardProps {
  item: AdvisorConversationItem;
  isAdopted: boolean;
  onToggleAcceptSwap: (swap: AcceptedSwapItem) => void;
  isTtsSupported: boolean;
  isSpeakingThis: boolean;
  onToggleSpeak: (item: AdvisorConversationItem) => void;
}

const SOURCE_LABELS: Record<'gemini' | 'local' | 'fallback', string> = {
  gemini: 'Gemini 2.5 Flash',
  local: 'Local LLM',
  fallback: 'Calibrated Advisory',
};

function SpeakAdviceButton({
  isTtsSupported,
  isSpeakingThis,
  onClick,
}: {
  isTtsSupported: boolean;
  isSpeakingThis: boolean;
  onClick: () => void;
}) {
  const btnStyle = isSpeakingThis
    ? 'bg-secondary text-on-secondary'
    : 'bg-surface-container text-on-surface hover:bg-surface-container-high';

  return (
    <button
      type="button"
      data-testid="voice-output-btn"
      disabled={!isTtsSupported}
      aria-label={isSpeakingThis ? 'Stop reading recommendation' : 'Read recommendation aloud'}
      aria-pressed={isSpeakingThis}
      title={
        isTtsSupported
          ? 'Read recommendation aloud'
          : 'Text-to-Speech is not supported in this browser'
      }
      onClick={onClick}
      className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors disabled:opacity-50 ${btnStyle}`}
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        {isSpeakingThis ? 'stop_circle' : 'volume_up'}
      </span>
      <span>{isSpeakingThis ? 'Stop Reading' : 'Read Advice Aloud'}</span>
    </button>
  );
}

/**
 * Structured Current Habit vs. Low-Emission Alternative card with physiological breakdown
 * and Web Speech read-aloud control.
 */
export const RecommendationCard = memo(function RecommendationCard({
  item,
  isAdopted,
  onToggleAcceptSwap,
  isTtsSupported,
  isSpeakingThis,
  onToggleSpeak,
}: RecommendationCardProps) {
  const { recommendation: rec } = item;

  return (
    <article
      data-testid="advisor-comparison-card"
      className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 shadow-sm flex flex-col gap-space-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Scenario · {item.timestamp} {item.cached ? '· Cached' : ''}
          </span>
          <h3 className="font-display font-bold text-base text-on-surface">{item.prompt}</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-bold">
            {SOURCE_LABELS[item.source]}
          </span>
          <SpeakAdviceButton
            isTtsSupported={isTtsSupported}
            isSpeakingThis={isSpeakingThis}
            onClick={() => onToggleSpeak(item)}
          />
          <button
            type="button"
            data-testid={`adopt-swap-${item.id}`}
            aria-pressed={isAdopted}
            onClick={() =>
              onToggleAcceptSwap({
                id: item.id,
                title: item.prompt,
                exposureSavedUgM3: rec.exposureSavedUgM3,
                emissionsAvoidedKg: rec.emissionsAvoidedKg,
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
          <p className="text-sm text-on-surface leading-snug">{rec.currentHabit}</p>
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
            {rec.lowEmissionAlternative}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <StatTile
          label="Exposure Saved"
          value={`-${rec.exposureSavedUgM3} µg/m³`}
          tone="text-tertiary"
        />
        <StatTile
          label="Emissions Avoided"
          value={`${rec.emissionsAvoidedKg} kg CO₂e`}
          tone="text-primary"
        />
        <StatTile label="Cost Tier" value={rec.costTier} />
        <StatTile label="Effort Level" value={rec.effortLevel} />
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
          {rec.physiologicalExplanation}
        </div>
      </details>
    </article>
  );
});

function StatTile({
  label,
  value,
  tone = 'text-on-surface',
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="p-2.5 rounded-lg bg-surface-container-low text-center">
      <span className="block text-[11px] text-on-surface-variant font-medium">{label}</span>
      <span className={`text-sm font-bold tabular-nums ${tone}`}>{value}</span>
    </div>
  );
}
