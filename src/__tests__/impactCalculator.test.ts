import { describe, expect, it } from 'vitest';
import { BASE_ROUTINE_ACTIONS, calculateCumulativeImpact } from '../utils/impactCalculator';

describe('calculateCumulativeImpact', () => {
  it('returns baseline values when no routine actions or swaps are selected', () => {
    const result = calculateCumulativeImpact(new Set(), [], 168);
    expect(result.totalExposureSavedUgM3).toBe(0);
    expect(result.totalEmissionsAvoidedKg).toBe(0);
    expect(result.completedActionsCount).toBe(0);
    expect(result.lungDefensePct).toBe(52);
  });

  it('sums checked routine actions and accepted GenAI swaps accurately', () => {
    const completed = new Set([BASE_ROUTINE_ACTIONS[0].id, BASE_ROUTINE_ACTIONS[1].id]);
    const swaps = [
      { id: 'swap-1', title: 'Induction cooking', exposureSavedUgM3: 40, emissionsAvoidedKg: 1.5 },
    ];

    const result = calculateCumulativeImpact(completed, swaps, 168);
    expect(result.totalExposureSavedUgM3).toBe(38 + 46 + 40);
    expect(result.totalEmissionsAvoidedKg).toBe(2.4 + 0.6 + 1.5);
    expect(result.completedActionsCount).toBe(3);
    expect(result.lungDefensePct).toBeGreaterThan(52);
    expect(result.lungDefensePct).toBeLessThanOrEqual(99);
  });
});
