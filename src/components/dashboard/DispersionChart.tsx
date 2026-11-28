import { memo } from 'react';
import type { ForecastPoint } from '../../types/aetherguard';
import { getAqiSeverity } from '../../utils/aqi';

interface DispersionChartProps {
  aqi: number;
  goldenWindow: string;
  forecast24h: ForecastPoint[];
}

/**
 * 24-hour smog dispersion SVG profile with fixed aspect ratio to prevent layout shift.
 */
export const DispersionChart = memo(function DispersionChart({
  aqi,
  goldenWindow,
  forecast24h,
}: DispersionChartProps) {
  const severity = getAqiSeverity(aqi);

  return (
    <div className="flex flex-col gap-2 pt-1" data-testid="forecast-24h-chart">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold text-on-surface flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            timeline
          </span>
          24h Smog Dispersion Profile
        </h2>
        <span className="text-xs text-tertiary font-bold flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
          {goldenWindow} Clearest Window
        </span>
      </div>

      <div className="w-full bg-surface-container-low rounded-xl p-3">
        <div className="w-full aspect-[16/4] min-h-[72px]">
          <svg
            role="img"
            aria-label="24 hour smog dispersion line chart showing morning peak, afternoon ventilation valley, and evening resurgence"
            className="w-full h-full"
            preserveAspectRatio="none"
            viewBox="0 0 320 64"
          >
            <path
              className="text-surface-container-high"
              d="M 0,22 Q 40,8 80,12 T 160,52 T 240,24 T 320,18 L 320,64 L 0,64 Z"
              fill="currentColor"
            />
            <path
              stroke={severity.accentHex}
              d="M 0,22 Q 40,8 80,12 T 160,52 T 240,24 T 320,18"
              fill="none"
              strokeWidth="2.5"
            />
            <circle fill={severity.accentHex} cx="80" cy="12" r="4.5" />
            <circle className="text-tertiary" cx="160" cy="52" fill="currentColor" r="5" />
            <circle fill={severity.accentHex} cx="240" cy="24" r="4.5" />
          </svg>
        </div>

        <div className="grid grid-cols-4 pt-2 text-center text-on-surface-variant text-xs">
          {forecast24h.map((pt) => (
            <div key={pt.time} className="flex flex-col items-center">
              <span className="text-on-surface font-bold tabular-nums">{pt.time}</span>
              <span
                className={`tabular-nums font-semibold ${
                  pt.isVentilationWindow ? 'text-tertiary font-bold' : 'text-error'
                }`}
              >
                AQI {pt.aqi}
              </span>
              <span
                className={`text-[10px] ${
                  pt.isVentilationWindow ? 'text-tertiary font-bold' : 'text-on-surface-variant'
                }`}
              >
                {pt.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
