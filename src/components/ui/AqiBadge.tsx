import { memo } from 'react';
import { getAqiSeverity } from '../../utils/aqi';

interface AqiBadgeProps {
  aqi: number;
  testId?: string;
}

/**
 * Triple-redundant AQI severity badge pairing semantic color, icon, and explicit text label.
 */
export const AqiBadge = memo(function AqiBadge({ aqi, testId }: AqiBadgeProps) {
  const severity = getAqiSeverity(aqi);

  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 py-1.5 rounded-full border text-xs font-bold ${severity.bgClass} ${severity.textClass} ${severity.borderClass}`}
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        {severity.iconName}
      </span>
      <span className="tabular-nums tracking-tight">
        AQI {aqi} · {severity.label}
      </span>
    </span>
  );
});
