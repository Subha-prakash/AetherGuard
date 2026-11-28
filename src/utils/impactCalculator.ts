/**
 * Pure calculation helpers for household PM2.5 inhalation saved and CO2e avoided.
 */

export interface RoutineActionItem {
  id: string;
  label: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
}

export interface AcceptedSwapItem {
  id: string;
  title: string;
  exposureSavedUgM3: number;
  emissionsAvoidedKg: number;
}

export interface CumulativeImpactSummary {
  totalExposureSavedUgM3: number;
  totalEmissionsAvoidedKg: number;
  lungDefensePct: number;
  completedActionsCount: number;
}

export const BASE_ROUTINE_ACTIONS: RoutineActionItem[] = [
  {
    id: 'routine-metro',
    label: 'Metro Express morning commute shift',
    exposureSavedUgM3: 38,
    emissionsAvoidedKg: 2.4,
  },
  {
    id: 'routine-hepa',
    label: 'Stage 3 indoor HEPA isolation (09:00–14:00)',
    exposureSavedUgM3: 46,
    emissionsAvoidedKg: 0.6,
  },
  {
    id: 'routine-window',
    label: '15-min Golden Window cross-ventilation',
    exposureSavedUgM3: 24,
    emissionsAvoidedKg: 0.4,
  },
  {
    id: 'routine-night',
    label: 'Evening bedroom Corsi-Rosenthal pre-purify',
    exposureSavedUgM3: 34,
    emissionsAvoidedKg: 0.8,
  },
];

/**
 * Computes cumulative household daily impact from checked routine actions and accepted GenAI swaps.
 */
export function calculateCumulativeImpact(
  completedRoutineIds: ReadonlySet<string>,
  acceptedSwaps: readonly AcceptedSwapItem[],
  ambientAqi: number
): CumulativeImpactSummary {
  let totalExposureSavedUgM3 = 0;
  let totalEmissionsAvoidedKg = 0;
  let completedActionsCount = 0;

  for (const action of BASE_ROUTINE_ACTIONS) {
    if (completedRoutineIds.has(action.id)) {
      totalExposureSavedUgM3 += action.exposureSavedUgM3;
      totalEmissionsAvoidedKg += action.emissionsAvoidedKg;
      completedActionsCount += 1;
    }
  }

  for (const swap of acceptedSwaps) {
    totalExposureSavedUgM3 += Math.max(0, swap.exposureSavedUgM3);
    totalEmissionsAvoidedKg += Math.max(0, swap.emissionsAvoidedKg);
    completedActionsCount += 1;
  }

  const baselineScale = Math.max(60, ambientAqi * 0.85);
  const lungDefensePct = Math.min(
    99,
    Math.round(52 + (totalExposureSavedUgM3 / baselineScale) * 40)
  );

  return {
    totalExposureSavedUgM3: Math.round(totalExposureSavedUgM3),
    totalEmissionsAvoidedKg: Math.round(totalEmissionsAvoidedKg * 10) / 10,
    lungDefensePct,
    completedActionsCount,
  };
}
