import { memo } from 'react';

interface ImpactMetricPillProps {
  label: string;
  value: string;
  unit?: string;
  sublabel?: string;
  accentClass?: string;
  iconName?: string;
  valueTestId?: string;
}

/**
 * Reusable metric card displaying tabular-numeral environmental telemetry and impact values.
 */
export const ImpactMetricPill = memo(function ImpactMetricPill({
  label,
  value,
  unit,
  sublabel,
  accentClass = 'text-on-surface',
  iconName,
  valueTestId,
}: ImpactMetricPillProps) {
  return (
    <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col justify-between">
      <span className="text-xs font-semibold text-on-surface-variant">{label}</span>
      <div className="my-1.5 flex items-baseline gap-1">
        <span
          data-testid={valueTestId}
          className={`font-display font-extrabold text-2xl sm:text-3xl tabular-nums leading-none ${accentClass}`}
        >
          {value}
        </span>
        {unit && <span className={`text-xs font-bold ${accentClass}`}>{unit}</span>}
      </div>
      {sublabel && (
        <span className="text-xs text-on-surface-variant flex items-center gap-1">
          {iconName && (
            <span
              className={`material-symbols-outlined text-[15px] ${accentClass}`}
              aria-hidden="true"
            >
              {iconName}
            </span>
          )}
          <span>{sublabel}</span>
        </span>
      )}
    </div>
  );
});
