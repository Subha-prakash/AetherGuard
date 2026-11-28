import { memo, useCallback, useState } from 'react';
import { CleanSwapsDirectory } from './CleanSwapsDirectory';
import { CollectiveImpactBanner } from './CollectiveImpactBanner';

interface CommunitySwapOption {
  id: string;
  label: string;
  co2Kg: number;
  pmUgM3: number;
  smokeAvoidedKg: number;
  benefitText: string;
}

const COMMUNITY_SWAPS: CommunitySwapOption[] = [
  {
    id: 'swap-transit',
    label: 'Switch 2 car commutes to Electric Line 8 (+4.2 kg CO₂)',
    co2Kg: 4.2,
    pmUgM3: 28,
    smokeAvoidedKg: 0.4,
    benefitText:
      'Replacing cold-start tailpipe trips during thermal inversion reduces street-level NO2 and secondary nitrate aerosol formation across the corridor.',
  },
  {
    id: 'swap-wood',
    label: 'Zero wood-burning fireplace pledge (+6.8 kg CO₂)',
    co2Kg: 6.8,
    pmUgM3: 45,
    smokeAvoidedKg: 1.8,
    benefitText:
      'Eliminating residential wood smoke removes high-toxicity PAH and black carbon particles that linger under stagnant winter inversion domes.',
  },
  {
    id: 'swap-induction',
    label: 'Induction / electric meal prep swap (+1.9 kg CO₂)',
    co2Kg: 1.9,
    pmUgM3: 32,
    smokeAvoidedKg: 0.3,
    benefitText:
      'Cutting indoor and neighborhood combustion emissions lowers ambient fine particulate load for neighboring apartments sharing courtyard air.',
  },
];

function sumLoggedSwaps(loggedSwapIds: readonly string[]) {
  return loggedSwapIds.reduce(
    (acc, id) => {
      const swap = COMMUNITY_SWAPS.find((s) => s.id === id);
      if (!swap) return acc;
      return {
        co2: acc.co2 + swap.co2Kg,
        pm: acc.pm + swap.pmUgM3,
        smoke: acc.smoke + swap.smokeAvoidedKg,
      };
    },
    { co2: 0, pm: 0, smoke: 0 }
  );
}

function computeCommunityTotals(loggedSwapIds: readonly string[], pledged: boolean) {
  const loggedMetrics = sumLoggedSwaps(loggedSwapIds);
  const latestSwap = COMMUNITY_SWAPS.find((s) => s.id === loggedSwapIds[0]) ?? null;
  const hasParticipated = pledged || loggedSwapIds.length > 0;
  return {
    activeHomes: 3420 + (hasParticipated ? 1 : 0),
    smogReductionPct: 18.4 + loggedSwapIds.length * 0.2 + (pledged ? 0.1 : 0),
    communityCo2Kg: Math.round(14280 + loggedMetrics.co2),
    communityPmSavedKg: 842 + loggedMetrics.smoke,
    personalCo2Kg: 68.4 + loggedMetrics.co2,
    personalPmUgM3: 142 + loggedMetrics.pm,
    lastLoggedBenefit: latestSwap ? latestSwap.benefitText : null,
  };
}

function SwapLoggerCard({
  selectedSwapId,
  onSelect,
  onLog,
}: {
  selectedSwapId: string;
  onSelect: (id: string) => void;
  onLog: () => void;
}) {
  return (
    <section
      aria-label="Log a Sustainable Swap"
      className="bg-surface-container-lowest rounded-2xl p-space-md border border-outline-variant/50 shadow-sm flex flex-col gap-3"
    >
      <h2 className="font-display font-bold text-base text-on-surface flex items-center gap-2">
        <span className="material-symbols-outlined text-primary text-[20px]" aria-hidden="true">
          add_circle
        </span>
        Log a Sustainable Swap
      </h2>
      <label
        htmlFor="community-swap-select"
        className="text-xs font-semibold text-on-surface-variant"
      >
        Choose a verified winter smog reduction action
      </label>
      <select
        id="community-swap-select"
        data-testid="community-swap-select"
        value={selectedSwapId}
        onChange={(e) => onSelect(e.target.value)}
        className="min-h-[44px] px-3 rounded-xl border border-outline-variant bg-surface-container-low text-xs font-semibold text-on-surface"
      >
        {COMMUNITY_SWAPS.map((swap) => (
          <option key={swap.id} value={swap.id}>
            {swap.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        data-testid="log-community-swap-btn"
        onClick={onLog}
        className="min-h-[44px] px-4 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
      >
        Log Swap &amp; Update Neighborhood Impact
      </button>
    </section>
  );
}

function MutualPledgeCard({ pledged, onToggle }: { pledged: boolean; onToggle: () => void }) {
  return (
    <section className="bg-surface-container-high rounded-2xl p-space-md flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-base text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-tertiary text-[22px]" aria-hidden="true">
            energy_savings_leaf
          </span>
          Winter Inversion Mutual Pledge
        </h2>
        <span className="text-xs text-tertiary font-bold tabular-nums">
          {pledged ? '1,895' : '1,894'} Pledged
        </span>
      </div>
      <p className="text-xs text-on-surface-variant leading-relaxed">
        Commit to zero wood-burning and switching morning car trips to Electric Line 8 during
        temperature inversion advisories.
      </p>
      <button
        type="button"
        data-testid="pledge-toggle-btn"
        aria-pressed={pledged}
        onClick={onToggle}
        className={`min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${pledged ? 'bg-tertiary-container text-on-tertiary' : 'bg-tertiary text-on-tertiary'}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          handshake
        </span>
        <span>{pledged ? 'Pledge Active' : 'Join Community Pledge'}</span>
      </button>
    </section>
  );
}

/**
 * Community Action Hub allowing households to log sustainable swaps that immediately
 * update both personal and neighborhood cumulative air quality metrics.
 */
export const CommunityActionHub = memo(function CommunityActionHub() {
  const [selectedSwapId, setSelectedSwapId] = useState<string>(COMMUNITY_SWAPS[0].id);
  const [loggedSwapIds, setLoggedSwapIds] = useState<string[]>([]);
  const [pledged, setPledged] = useState(false);

  const totals = computeCommunityTotals(loggedSwapIds, pledged);
  const handleLogSwap = useCallback(() => {
    setLoggedSwapIds((prev) => (prev.includes(selectedSwapId) ? prev : [selectedSwapId, ...prev]));
  }, [selectedSwapId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter" data-testid="community-action-hub">
      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <CollectiveImpactBanner {...totals} />
        <SwapLoggerCard
          selectedSwapId={selectedSwapId}
          onSelect={setSelectedSwapId}
          onLog={handleLogSwap}
        />
        <MutualPledgeCard pledged={pledged} onToggle={() => setPledged((p) => !p)} />
      </div>
      <CleanSwapsDirectory />
    </div>
  );
});
