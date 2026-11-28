import { AQI_THRESHOLDS } from '../constants/airQuality';

export interface AqiSeverityMeta {
  tier: 'Good' | 'Moderate' | 'Sensitive' | 'Unhealthy' | 'Hazardous';
  label: string;
  iconName: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentHex: string;
  whoMultiple: string;
}

/**
 * Maps numeric AQI to WCAG 2.1 AA+ (>= 4.5:1) color, text label, and icon metadata.
 * Never relies on color alone to convey severity.
 */
export function getAqiSeverity(aqi: number): AqiSeverityMeta {
  if (aqi <= AQI_THRESHOLDS.GOOD_MAX) {
    return {
      tier: 'Good',
      label: 'Good',
      iconName: 'verified_user',
      bgClass: 'bg-[#ECFDF5]',
      textClass: 'text-[#065F46]',
      borderClass: 'border-[#10B981]/30',
      accentHex: '#10B981',
      whoMultiple: 'Within WHO Guideline',
    };
  }
  if (aqi <= AQI_THRESHOLDS.MODERATE_MAX) {
    return {
      tier: 'Moderate',
      label: 'Moderate',
      iconName: 'info',
      bgClass: 'bg-[#FFFBEB]',
      textClass: 'text-[#78350F]',
      borderClass: 'border-[#F59E0B]/35',
      accentHex: '#F59E0B',
      whoMultiple: '1.5x WHO Limit',
    };
  }
  if (aqi <= AQI_THRESHOLDS.SENSITIVE_MAX) {
    return {
      tier: 'Sensitive',
      label: 'Sensitive Groups',
      iconName: 'health_and_safety',
      bgClass: 'bg-[#FFF7ED]',
      textClass: 'text-[#7C2D12]',
      borderClass: 'border-[#F97316]/35',
      accentHex: '#F97316',
      whoMultiple: '2.4x WHO Limit',
    };
  }
  if (aqi <= AQI_THRESHOLDS.UNHEALTHY_MAX) {
    return {
      tier: 'Unhealthy',
      label: 'Unhealthy',
      iconName: 'masks',
      bgClass: 'bg-[#FEF2F2]',
      textClass: 'text-[#7F1D1D]',
      borderClass: 'border-[#EF4444]/35',
      accentHex: '#EF4444',
      whoMultiple: '3.5x WHO Limit',
    };
  }
  return {
    tier: 'Hazardous',
    label: 'Hazardous',
    iconName: 'warning',
    bgClass: 'bg-[#F5F3FF]',
    textClass: 'text-[#4C1D95]',
    borderClass: 'border-[#8B5CF6]/35',
    accentHex: '#8B5CF6',
    whoMultiple: '5.0x+ WHO Limit',
  };
}

/**
 * Fuzzes coordinates to 2 decimal places (~1.1 km / neighborhood level)
 * so exact home addresses are never transmitted.
 */
export function fuzzCoordinate(coord: number): number {
  return Math.round(coord * 100) / 100;
}
