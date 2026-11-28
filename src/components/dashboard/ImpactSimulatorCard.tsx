import { memo } from 'react';
import type { CumulativeImpactSummary } from '../../utils/impactCalculator';
import { ImpactMetricPill } from '../ui/ImpactMetricPill';

interface ImpactSimulatorCardProps {
  impactSummary: CumulativeImpactSummary;
}

/**
 * Interactive cumulative Household Daily Impact Summary card.
 */
export const ImpactSimulatorCard = memo(function ImpactSimulatorCard({
  impactSummary,
}: ImpactSimulatorCardProps) {
  return (
    <section
      aria-label="Household Daily Impact Summary"
      className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-sm shadow-sm"
      data-testid="household-impact-simulator"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] text-tertiary" aria-hidden="true">
            vital_signs
          </span>
          <h2 className="font-display font-bold text-lg text-on-surface">
            Household Daily Impact Summary
          </h2>
        </div>
        <span
          data-testid="impact-actions-count"
          className="text-xs text-tertiary font-bold tabular-nums"
        >
          {impactSummary.completedActionsCount} Active Swaps
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
        <ImpactMetricPill
          label="PM2.5 Inhalation Saved"
          value={String(impactSummary.totalExposureSavedUgM3)}
          unit="µg/m³"
          sublabel="Live routine + AI swaps"
          iconName="trending_down"
          accentClass="text-tertiary"
          valueTestId="impact-exposure-total"
        />
        <ImpactMetricPill
          label="Emissions Avoided"
          value={String(impactSummary.totalEmissionsAvoidedKg)}
          unit="kg CO₂e"
          sublabel="Clean transit & heat"
          iconName="eco"
          accentClass="text-primary"
          valueTestId="impact-emissions-total"
        />
        <ImpactMetricPill
          label="Lung Defense Level"
          value={`${impactSummary.lungDefensePct}%`}
          sublabel="Toggle actions to simulate"
          accentClass="text-secondary"
          valueTestId="impact-defense-pct"
        />
      </div>
    </section>
  );
});
