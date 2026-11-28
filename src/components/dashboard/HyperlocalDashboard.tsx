import { memo, useState } from 'react';
import type { ActiveTab, LiveAqiData } from '../../types/aetherguard';
import type { CumulativeImpactSummary } from '../../utils/impactCalculator';
import { AqiHeroCard } from './AqiHeroCard';
import { DispersionChart } from './DispersionChart';
import { ImpactSimulatorCard } from './ImpactSimulatorCard';
import { RoutineTimeline } from './RoutineTimeline';

interface HyperlocalDashboardProps {
  aqiData: LiveAqiData | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onAskAdvisor: (prompt: string) => void;
  completedRoutineIds: ReadonlySet<string>;
  onToggleRoutineAction: (id: string) => void;
  impactSummary: CumulativeImpactSummary;
}

/**
 * Main hyperlocal air quality command dashboard composing live diagnostics, forecast,
 * interactive daily impact simulator, and scheduled routine timeline.
 */
export const HyperlocalDashboard = memo(function HyperlocalDashboard({
  aqiData,
  loading,
  onRefresh,
  onNavigateTab,
  onAskAdvisor,
  completedRoutineIds,
  onToggleRoutineAction,
  impactSummary,
}: HyperlocalDashboardProps) {
  const [audioPlaying, setAudioPlaying] = useState(false);

  if (loading || !aqiData) {
    return (
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter"
        data-testid="dashboard-skeleton"
        aria-busy="true"
        aria-label="Loading air quality telemetry"
      >
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/40 min-h-[380px] animate-pulse" />
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/40 min-h-[380px] animate-pulse" />
      </div>
    );
  }

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter"
      data-testid="hyperlocal-command-dashboard"
    >
      <div className="lg:col-span-7 flex flex-col gap-space-md">
        <section
          aria-label="Current Air Quality Diagnostics"
          className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
          data-testid="aqi-hero-gauge"
        >
          <AqiHeroCard aqiData={aqiData} onRefresh={onRefresh} />
          <DispersionChart
            aqi={aqiData.aqi}
            goldenWindow={aqiData.goldenWindow}
            forecast24h={aqiData.forecast24h}
          />
          <div className="bg-primary-container text-on-primary rounded-xl p-space-md flex flex-col gap-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-[18px] text-on-primary-container"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <span className="text-xs font-bold tracking-wide">GenAI Atmospheric Brief</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest/20 text-on-primary text-[11px] font-semibold">
                {aqiData.smogContext}
              </span>
            </div>
            <p className="text-sm text-on-primary leading-relaxed">
              Layer trapping particulate matter until{' '}
              <strong className="text-on-primary-container">{aqiData.inversionLiftTime}</strong> in{' '}
              {aqiData.neighborhoodName}. Recommended: sealed indoor filtration until{' '}
              <strong className="text-on-primary-container">{aqiData.goldenWindow}</strong>.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-on-primary/85 tabular-nums">
                Updated {aqiData.updatedAt} · Local Sounding Model
              </span>
              <button
                type="button"
                data-testid="audio-brief-btn"
                aria-pressed={audioPlaying}
                onClick={() => setAudioPlaying((p) => !p)}
                className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {audioPlaying ? 'graphic_eq' : 'volume_up'}
                </span>
                <span>{audioPlaying ? 'Playing Brief...' : 'Audio Brief'}</span>
              </button>
            </div>
          </div>
        </section>

        <ImpactSimulatorCard impactSummary={impactSummary} />
      </div>

      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <RoutineTimeline
          completedRoutineIds={completedRoutineIds}
          onToggleRoutineAction={onToggleRoutineAction}
          onNavigateTab={onNavigateTab}
        />

        <button
          type="button"
          data-testid="ask-ai-launcher-btn"
          onClick={() => onAskAdvisor('Should I walk my dog during the 2 PM ventilation window?')}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-primary to-secondary text-on-primary px-space-md py-3.5 flex items-center justify-between shadow-md hover:opacity-95 transition-opacity"
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <span className="material-symbols-outlined text-[24px] shrink-0" aria-hidden="true">
              smart_toy
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold">Ask AI Smog Advisor</span>
              <span className="text-xs text-on-primary/90 truncate">
                &ldquo;Should I walk my dog during the 2 PM window?&rdquo;
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </div>
    </div>
  );
});
