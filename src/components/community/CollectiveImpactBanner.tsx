import { memo } from 'react';

interface CollectiveImpactBannerProps {
  activeHomes: number;
  smogReductionPct: number;
  communityCo2Kg: number;
  communityPmSavedKg: number;
  personalCo2Kg: number;
  personalPmUgM3: number;
  lastLoggedBenefit: string | null;
}

function CommunityStatGrid({
  communityCo2Kg,
  communityPmSavedKg,
}: {
  communityCo2Kg: number;
  communityPmSavedKg: number;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
        <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">
          commute
        </span>
        <span
          data-testid="community-co2-total"
          className="font-display font-bold text-base text-on-surface tabular-nums"
        >
          {communityCo2Kg.toLocaleString()}
        </span>
        <span className="text-[10px] text-on-surface-variant">kg CO₂ Transit</span>
      </div>
      <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
        <span className="material-symbols-outlined text-tertiary text-[20px]" aria-hidden="true">
          heat_pump
        </span>
        <span
          data-testid="community-smoke-total"
          className="font-display font-bold text-base text-tertiary tabular-nums"
        >
          {communityPmSavedKg.toFixed(1)}
        </span>
        <span className="text-[10px] text-on-surface-variant">kg Smoke Avoided</span>
      </div>
      <div className="flex flex-col items-center p-2.5 rounded-xl bg-surface-container-lowest text-center">
        <span className="material-symbols-outlined text-secondary text-[20px]" aria-hidden="true">
          air_purifier
        </span>
        <span className="font-display font-bold text-base text-secondary tabular-nums">412</span>
        <span className="text-[10px] text-on-surface-variant">Safe Shelters</span>
      </div>
    </div>
  );
}

/**
 * Displays neighborhood collective impact metrics paired with personal contribution deltas.
 */
export const CollectiveImpactBanner = memo(function CollectiveImpactBanner(
  props: CollectiveImpactBannerProps
) {
  return (
    <section
      data-testid="community-hero-banner"
      className="bg-gradient-to-br from-tertiary/10 via-surface-container-high to-surface-container rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 shadow-sm flex flex-col gap-space-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-tertiary text-on-tertiary text-xs font-bold">
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            park
          </span>
          Collective Action
        </span>
        <span
          data-testid="community-active-homes"
          className="inline-flex items-center gap-1 text-on-surface-variant text-xs font-semibold tabular-nums"
        >
          <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
            group
          </span>
          {props.activeHomes.toLocaleString()} Active Homes
        </span>
      </div>

      <div>
        <h1 className="font-display font-bold text-2xl text-on-surface tracking-tight mt-1">
          Neighborhood Smog Load Reduced by{' '}
          <span
            data-testid="community-smog-reduction"
            className="text-tertiary font-extrabold tabular-nums"
          >
            -{props.smogReductionPct.toFixed(1)}%
          </span>
        </h1>
        <p className="text-xs text-on-surface-variant mt-1">
          Personal logged impact:{' '}
          <strong data-testid="personal-community-co2" className="text-on-surface tabular-nums">
            {props.personalCo2Kg.toFixed(1)} kg CO₂e
          </strong>{' '}
          &amp;{' '}
          <strong data-testid="personal-community-pm" className="text-tertiary tabular-nums">
            {props.personalPmUgM3} µg/m³ PM2.5
          </strong>{' '}
          avoided this month.
        </p>
      </div>

      {props.lastLoggedBenefit && (
        <div
          role="status"
          data-testid="community-benefit-banner"
          className="p-3 rounded-xl bg-tertiary-container text-on-tertiary text-xs leading-relaxed"
        >
          <strong>Community Air Benefit:</strong> {props.lastLoggedBenefit}
        </div>
      )}

      <CommunityStatGrid
        communityCo2Kg={props.communityCo2Kg}
        communityPmSavedKg={props.communityPmSavedKg}
      />
    </section>
  );
});
