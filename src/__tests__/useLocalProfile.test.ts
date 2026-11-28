import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useLocalProfile } from '../hooks/useLocalProfile';

describe('useLocalProfile consent and persistence branches', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts pending, persists when granted, and clears profile when declined', () => {
    const { result } = renderHook(() => useLocalProfile());
    expect(result.current.consentStatus).toBe('pending');

    act(() => {
      result.current.grantConsent();
    });
    expect(result.current.consentStatus).toBe('granted');
    expect(localStorage.getItem('aetherguard_storage_consent_v1')).toBe('granted');

    act(() => {
      result.current.updateProfile({
        housingType: 'Ground Floor House',
        vulnerableMembers: 'Senior citizen',
        heatingAndCooking: 'Electric heat pump',
        commuteMode: 'Electric bus',
      });
    });
    expect(localStorage.getItem('aetherguard_household_profile_v1')).toContain(
      'Ground Floor House'
    );

    act(() => {
      result.current.declineConsent();
    });
    expect(result.current.consentStatus).toBe('declined');
    expect(localStorage.getItem('aetherguard_household_profile_v1')).toBeNull();
  });

  it('loads previously saved profile cleanly when consent was granted', () => {
    localStorage.setItem('aetherguard_storage_consent_v1', 'granted');
    localStorage.setItem(
      'aetherguard_household_profile_v1',
      JSON.stringify({ housingType: '2nd Floor Condo' })
    );

    const { result } = renderHook(() => useLocalProfile());
    expect(result.current.consentStatus).toBe('granted');
    expect(result.current.profile.housingType).toBe('2nd Floor Condo');
  });

  it('handles corrupted stored JSON gracefully', () => {
    localStorage.setItem('aetherguard_storage_consent_v1', 'granted');
    localStorage.setItem('aetherguard_household_profile_v1', '{invalid-json');

    const { result } = renderHook(() => useLocalProfile());
    expect(result.current.profile.housingType).toBe('3rd Floor Apartment');
  });
});
