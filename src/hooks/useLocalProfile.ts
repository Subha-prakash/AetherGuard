import { useCallback, useState } from 'react';
import type { HouseholdProfile } from '../types/aetherguard';

const PROFILE_STORAGE_KEY = 'aetherguard_household_profile_v1';
const CONSENT_STORAGE_KEY = 'aetherguard_storage_consent_v1';

export type ConsentStatus = 'pending' | 'granted' | 'declined';

export const DEFAULT_PROFILE: HouseholdProfile = {
  housingType: '3rd Floor Apartment',
  vulnerableMembers: '2 Kids (4 & 7, Mild Asthma)',
  heatingAndCooking: 'Gas Stove & Radiators',
  commuteMode: 'Public Transit Commuter',
};

function loadInitialConsent(): ConsentStatus {
  try {
    const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (saved === 'granted' || saved === 'declined') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'pending';
}

function loadInitialProfile(consent: ConsentStatus): HouseholdProfile {
  if (consent !== 'granted') return DEFAULT_PROFILE;
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<HouseholdProfile>;
    return {
      housingType: typeof parsed.housingType === 'string' ? parsed.housingType : DEFAULT_PROFILE.housingType,
      vulnerableMembers:
        typeof parsed.vulnerableMembers === 'string'
          ? parsed.vulnerableMembers
          : DEFAULT_PROFILE.vulnerableMembers,
      heatingAndCooking:
        typeof parsed.heatingAndCooking === 'string'
          ? parsed.heatingAndCooking
          : DEFAULT_PROFILE.heatingAndCooking,
      commuteMode: typeof parsed.commuteMode === 'string' ? parsed.commuteMode : DEFAULT_PROFILE.commuteMode,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function useLocalProfile() {
  const [consentStatus, setConsentStatus] = useState<ConsentStatus>(() => loadInitialConsent());
  const [profile, setProfile] = useState<HouseholdProfile>(() =>
    loadInitialProfile(loadInitialConsent())
  );

  const grantConsent = useCallback(() => {
    setConsentStatus('granted');
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'granted');
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile]);

  const declineConsent = useCallback(() => {
    setConsentStatus('declined');
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, 'declined');
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateProfile = useCallback(
    (next: HouseholdProfile) => {
      setProfile(next);
      if (consentStatus === 'granted') {
        try {
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
    },
    [consentStatus]
  );

  return {
    profile,
    updateProfile,
    consentStatus,
    grantConsent,
    declineConsent,
  };
}
