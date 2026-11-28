import { memo } from 'react';
import type { LiveAqiData } from '../../types/aetherguard';
import { getAqiSeverity, type AqiSeverityMeta } from '../../utils/aqi';
import { AqiBadge } from '../ui/AqiBadge';

interface AqiHeroCardProps {
  aqiData: LiveAqiData;
  onRefresh: () => void;
}

function MetricWell({
  label,
  icon,
  value,
  unit,
  note,
  noteClass = 'text-on-surface-variant',
}: {
  label: string;
  icon: string;
  value: string;
  unit?: string;
  note: string;
  noteClass?: string;
}) {
  return (
    <div className="bg-surface-container-lowest p-3 rounded-lg flex flex-col border border-outline-variant/30">
      <div className="flex items-center justify-between text-on-surface-variant">
        <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <span className="font-display font-bold text-lg text-on-surface tabular-nums mt-0.5">
        {value}{' '}
        {unit && <span className="text-xs font-medium text-on-surface-variant">{unit}</span>}
      </span>
      <span className={`text-[11px] font-bold ${noteClass}`}>{note}</span>
    </div>
  );
}

function RadialGauge({
  aqi,
  dominantPollutant,
  severity,
}: {
  aqi: number;
  dominantPollutant: string;
  severity: AqiSeverityMeta;
}) {
  const circumference = 2 * Math.PI * 42;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0.08, aqi / 300)));

  return (
    <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
      <svg
        role="img"
        aria-label={`Air Quality Index radial gauge showing ${aqi}, ${severity.label}`}
        className="w-full h-full -rotate-90"
        viewBox="0 0 100 100"
      >
        <circle
          className="text-surface-container-highest"
          cx="50"
          cy="50"
          fill="transparent"
          r="42"
          stroke="currentColor"
          strokeWidth="8"
        />
        <circle
          cx="50"
          cy="50"
          fill="transparent"
          r="42"
          stroke={severity.accentHex}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          strokeWidth="8"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          data-testid="aqi-numeric-value"
          className="font-display font-extrabold text-4xl text-on-surface tracking-tight tabular-nums leading-none"
        >
          {aqi}
        </span>
        <span className={`text-[11px] font-bold mt-1 ${severity.textClass}`}>
          {dominantPollutant} Dominant
        </span>
      </div>
    </div>
  );
}

/**
 * Displays the radial AQI gauge, PM2.5/PM10/temp/humidity breakdown, and refresh control.
 */
export const AqiHeroCard = memo(function AqiHeroCard({ aqiData, onRefresh }: AqiHeroCardProps) {
  const severity = getAqiSeverity(aqiData.aqi);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
            air
          </span>
          <h1 className="font-display font-bold text-xl text-on-surface">Atmospheric Monitor</h1>
        </div>
        <div className="flex items-center gap-2">
          <AqiBadge aqi={aqiData.aqi} testId="aqi-severity-pill" />
          <button
            type="button"
            data-testid="refresh-aqi-btn"
            onClick={onRefresh}
            aria-label="Refresh air quality telemetry"
            className="min-h-[44px] min-w-[44px] rounded-full bg-surface-container-low hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              refresh
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-space-md bg-surface-container-low rounded-xl p-space-md">
        <RadialGauge
          aqi={aqiData.aqi}
          dominantPollutant={aqiData.dominantPollutant}
          severity={severity}
        />
        <div className="flex-1 w-full grid grid-cols-2 gap-space-sm">
          <MetricWell
            label="PM2.5"
            icon="grain"
            value={`${aqiData.pm25}`}
            unit="µg/m³"
            note={severity.whoMultiple}
            noteClass={severity.textClass}
          />
          <MetricWell
            label="PM10"
            icon="blur_on"
            value={`${aqiData.pm10}`}
            unit="µg/m³"
            note="Coarse Dust"
          />
          <MetricWell
            label="Temp"
            icon="ac_unit"
            value={`${aqiData.temperatureC}°C`}
            unit={`${Math.round((aqiData.temperatureC * 9) / 5 + 32)}°F`}
            note="Inversion Floor"
            noteClass="text-secondary"
          />
          <MetricWell
            label="Humidity"
            icon="water_drop"
            value={`${aqiData.humidityPct}%`}
            note="Stagnant Air"
          />
        </div>
      </div>
    </>
  );
});
