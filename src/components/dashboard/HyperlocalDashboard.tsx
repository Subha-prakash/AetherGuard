import { useState } from 'react';
import type { ActiveTab, LiveAqiData } from '../../types/aetherguard';
import { getAqiSeverity } from '../../utils/aqi';

interface HyperlocalDashboardProps {
  aqiData: LiveAqiData | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onAskAdvisor: (prompt: string) => void;
}

export function HyperlocalDashboard({
  aqiData,
  loading,
  onRefresh,
  onNavigateTab,
  onAskAdvisor,
}: HyperlocalDashboardProps) {
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [reminderSet, setReminderSet] = useState(false);
  const [purifyActive, setPurifyActive] = useState(false);

  if (loading || !aqiData) {
    return (
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-gutter"
        data-testid="dashboard-skeleton"
        aria-busy="true"
        aria-label="Loading air quality telemetry"
      >
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/40 min-h-[380px] animate-pulse flex flex-col justify-between">
          <div className="h-6 w-48 bg-surface-container-high rounded-md" />
          <div className="h-36 w-full bg-surface-container-low rounded-xl" />
          <div className="h-20 w-full bg-surface-container-low rounded-xl" />
        </div>
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-space-lg border border-outline-variant/40 min-h-[380px] animate-pulse flex flex-col gap-4">
          <div className="h-6 w-40 bg-surface-container-high rounded-md" />
          <div className="h-28 w-full bg-surface-container-low rounded-xl" />
          <div className="h-28 w-full bg-surface-container-low rounded-xl" />
        </div>
      </div>
    );
  }

  const severity = getAqiSeverity(aqiData.aqi);
  const circumference = 2 * Math.PI * 42; // 263.89
  const clampedRatio = Math.min(1, Math.max(0.08, aqiData.aqi / 300));
  const dashOffset = circumference * (1 - clampedRatio);

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-12 gap-gutter"
      data-testid="hyperlocal-command-dashboard"
    >
      {/* Left 7 Columns: Live AQI Hero Gauge, 24h Forecast, GenAI Brief */}
      <div className="lg:col-span-7 flex flex-col gap-space-md">
        {/* Live Atmospheric Diagnostic Card */}
        <section
          aria-label="Current Air Quality Diagnostics"
          className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
          data-testid="aqi-hero-gauge"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                air
              </span>
              <h1 className="font-display font-bold text-xl text-on-surface">
                Atmospheric Monitor
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <span
                data-testid="aqi-severity-pill"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold ${severity.bgClass} ${severity.textClass} ${severity.borderClass}`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {severity.iconName}
                </span>
                <span className="tabular-nums">
                  AQI {aqiData.aqi} · {severity.label}
                </span>
              </span>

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

          {/* Radial Gauge + 4 Telemetry Wells */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-space-md bg-surface-container-low rounded-xl p-space-md">
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 100 100">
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
                  {aqiData.aqi}
                </span>
                <span className={`text-[11px] font-bold mt-1 ${severity.textClass}`}>
                  {aqiData.dominantPollutant} Dominant
                </span>
              </div>
            </div>

            <div className="flex-1 w-full grid grid-cols-2 gap-space-sm">
              <div className="bg-surface-container-lowest p-3 rounded-lg flex flex-col border border-outline-variant/30">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span className="text-[11px] font-bold uppercase tracking-wider">PM2.5</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    grain
                  </span>
                </div>
                <span className="font-display font-bold text-lg text-on-surface tabular-nums mt-0.5">
                  {aqiData.pm25}{' '}
                  <span className="text-xs font-medium text-on-surface-variant">µg/m³</span>
                </span>
                <span className={`text-[11px] font-bold ${severity.textClass}`}>
                  {severity.whoMultiple}
                </span>
              </div>

              <div className="bg-surface-container-lowest p-3 rounded-lg flex flex-col border border-outline-variant/30">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span className="text-[11px] font-bold uppercase tracking-wider">PM10</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    blur_on
                  </span>
                </div>
                <span className="font-display font-bold text-lg text-on-surface tabular-nums mt-0.5">
                  {aqiData.pm10}{' '}
                  <span className="text-xs font-medium text-on-surface-variant">µg/m³</span>
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant">Coarse Dust</span>
              </div>

              <div className="bg-surface-container-lowest p-3 rounded-lg flex flex-col border border-outline-variant/30">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Temp</span>
                  <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                    ac_unit
                  </span>
                </div>
                <span className="font-display font-bold text-lg text-on-surface tabular-nums mt-0.5">
                  {aqiData.temperatureC}°C{' '}
                  <span className="text-xs font-medium text-on-surface-variant">
                    {Math.round((aqiData.temperatureC * 9) / 5 + 32)}°F
                  </span>
                </span>
                <span className="text-[11px] font-bold text-secondary">Inversion Floor</span>
              </div>

              <div className="bg-surface-container-lowest p-3 rounded-lg flex flex-col border border-outline-variant/30">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span className="text-[11px] font-bold uppercase tracking-wider">Humidity</span>
                  <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                    water_drop
                  </span>
                </div>
                <span className="font-display font-bold text-lg text-on-surface tabular-nums mt-0.5">
                  {aqiData.humidityPct}%
                </span>
                <span className="text-[11px] font-medium text-on-surface-variant">Stagnant Air</span>
              </div>
            </div>
          </div>

          {/* 24-Hour Smog Dispersion Forecast */}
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
                {aqiData.goldenWindow} Clearest Window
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
                {aqiData.forecast24h.map((pt) => (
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

          {/* GenAI Plain-Language Atmospheric Brief */}
          <div className="bg-primary-container text-on-primary rounded-xl p-space-md flex flex-col gap-2.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-on-primary-container" aria-hidden="true">
                  auto_awesome
                </span>
                <span className="text-xs font-bold tracking-wide">GenAI Atmospheric Brief</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest/20 text-on-primary text-[11px] font-semibold">
                High Diagnostic Fidelity
              </span>
            </div>
            <p className="text-sm text-on-primary leading-relaxed">
              Winter inversion layer trapping particulate matter until{' '}
              <strong className="text-on-primary-container">{aqiData.inversionLiftTime}</strong> in{' '}
              {aqiData.neighborhoodName}. Recommended: sealed indoor filtration until{' '}
              <strong className="text-on-primary-container">{aqiData.goldenWindow}</strong>.
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-on-primary/85 tabular-nums">
                Updated {aqiData.updatedAt} · Local Sounding Model
              </span>
              <button
                type="button"
                data-testid="audio-brief-btn"
                aria-pressed={audioPlaying}
                onClick={() => setAudioPlaying((p) => !p)}
                className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {audioPlaying ? 'graphic_eq' : 'volume_up'}
                </span>
                <span>{audioPlaying ? 'Playing Brief...' : 'Audio Brief'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Direct Cumulative Impact Scorecards */}
        <section
          aria-label="Cumulative Health Impact"
          className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-sm shadow-sm"
          data-testid="impact-scorecard"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-tertiary" aria-hidden="true">
                vital_signs
              </span>
              <h2 className="font-display font-bold text-lg text-on-surface">
                Daily Protected Health
              </h2>
            </div>
            <span className="text-xs text-on-surface-variant font-medium">Aggregated Today</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
            <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">Exposure Avoided</span>
              <div className="my-1.5">
                <span className="font-display font-extrabold text-3xl text-tertiary tabular-nums leading-none">
                  142
                </span>
                <span className="text-xs text-tertiary font-bold ml-1">µg/m³</span>
              </div>
              <span className="text-xs text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-tertiary" aria-hidden="true">
                  trending_down
                </span>
                -31% Lung burden
              </span>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">Clean Transit Shift</span>
              <div className="my-1.5">
                <span className="font-display font-extrabold text-2xl text-primary tabular-nums leading-tight">
                  4.2 <span className="text-xs font-medium text-on-surface-variant">kg CO₂</span>
                </span>
                <p className="text-xs text-on-surface-variant font-medium mt-0.5 tabular-nums">
                  18g PM2.5 Prevented
                </p>
              </div>
              <span className="text-xs text-tertiary font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  eco
                </span>
                Metro commuter shift
              </span>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">Lung Defense Level</span>
              <div className="my-1.5 flex items-baseline gap-1.5">
                <span className="font-display font-extrabold text-3xl text-secondary tabular-nums leading-none">
                  92%
                </span>
                <span className="text-xs text-secondary font-bold">Optimal</span>
              </div>
              <span className="text-xs text-on-surface-variant">Proactive mask &amp; filter</span>
            </div>
          </div>
        </section>
      </div>

      {/* Right 5 Columns: Personalized Daily Routine Timeline & Quick AI Launcher */}
      <div className="lg:col-span-5 flex flex-col gap-space-md">
        <section
          aria-label="Personalized Daily Environmental Routine"
          className="bg-surface-container-lowest rounded-2xl p-space-md sm:p-space-lg border border-outline-variant/50 flex flex-col gap-space-md shadow-sm"
          data-testid="routine-timeline"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                schedule
              </span>
              <h2 className="font-display font-bold text-lg text-on-surface">
                Scheduled Smog Defense
              </h2>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-xs font-semibold">
              Today
            </span>
          </div>

          <div className="flex flex-col gap-space-sm">
            {/* Block 1: Morning Commute */}
            <article className="bg-surface-container-low rounded-xl p-space-md flex flex-col gap-2 border-l-4 border-error">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                    directions_subway
                  </span>
                  <h3 className="text-sm font-bold text-on-surface tabular-nums">
                    07:30 – 08:45 · Morning Commute
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container text-[11px] font-bold">
                  Peak Smog
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Take Metro Express line instead of walking or cycling. Cuts PM2.5 inhalation by 64%.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary text-[11px] font-bold tabular-nums">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    health_and_safety
                  </span>
                  Saved: 38 µg/m³
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('community-impact')}
                  className="min-h-[44px] px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold inline-flex items-center gap-1 hover:bg-primary-container transition-colors"
                >
                  <span>View Clean Route</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </div>
            </article>

            {/* Block 2: Work / School */}
            <article className="bg-surface-container-low rounded-xl p-space-md flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                    domain
                  </span>
                  <h3 className="text-sm font-bold text-on-surface tabular-nums">
                    09:00 – 14:00 · Work / School
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface text-[11px] font-semibold">
                  Indoor Isolation
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Run HEPA units at Stage 3. Keep street-facing windows sealed during thermal inversion.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-bold tabular-nums">
                  <span className="material-symbols-outlined text-[14px] text-tertiary" aria-hidden="true">
                    check_circle
                  </span>
                  Indoor Target: 24 AQI
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab('home-iaq-hub')}
                  className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-highest text-on-surface hover:bg-surface-variant text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    sync
                  </span>
                  <span>Sync IAQ Hub</span>
                </button>
              </div>
            </article>

            {/* Block 3: Golden Ventilation Window */}
            <article className="bg-tertiary-container text-on-tertiary rounded-xl p-space-md flex flex-col gap-2 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    window_open
                  </span>
                  <h3 className="text-sm font-bold tabular-nums">
                    {aqiData.goldenWindow} · Golden Window
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-on-tertiary text-tertiary text-[11px] font-bold">
                  Golden Hour
                </span>
              </div>
              <p className="text-xs text-on-tertiary/95 leading-relaxed">
                Inversion layer lifts. Safest 90-minute window for cross-ventilation and outdoor walks.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-on-tertiary-container text-on-tertiary-fixed text-[11px] font-bold">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    air
                  </span>
                  Peak dispersion benefit
                </span>
                <button
                  type="button"
                  data-testid="golden-window-reminder-btn"
                  aria-pressed={reminderSet}
                  onClick={() => setReminderSet((v) => !v)}
                  className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-lowest text-tertiary text-xs font-bold flex items-center gap-1 shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {reminderSet ? 'notifications_active' : 'notification_add'}
                  </span>
                  <span>{reminderSet ? 'Reminder Set' : 'Set Reminder'}</span>
                </button>
              </div>
            </article>

            {/* Block 4: Evening Recovery */}
            <article className="bg-surface-container-low rounded-xl p-space-md flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                    nightlight
                  </span>
                  <h3 className="text-sm font-bold text-on-surface tabular-nums">
                    18:00 – 21:00 · Evening Recovery
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface-variant text-[11px] font-semibold">
                  Secondary Spike
                </span>
              </div>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Wood smoke &amp; evening traffic resurgence. Activate bedroom Corsi-Rosenthal box 45m before sleep.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs text-on-surface-variant tabular-nums">
                  Target Bedroom PM2.5 &lt; 5 µg/m³
                </span>
                <button
                  type="button"
                  data-testid="pre-purify-btn"
                  aria-pressed={purifyActive}
                  onClick={() => setPurifyActive((v) => !v)}
                  className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    purifyActive
                      ? 'bg-tertiary text-on-tertiary'
                      : 'bg-surface-container-highest text-on-surface hover:bg-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    power_settings_new
                  </span>
                  <span>{purifyActive ? 'Purifier Scheduled' : 'Pre-Purify Home'}</span>
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Quick AI Launcher */}
        <button
          type="button"
          data-testid="ask-ai-launcher-btn"
          onClick={() => onAskAdvisor('Should I walk my dog during the 2 PM ventilation window?')}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-primary to-secondary text-on-primary px-space-md py-3.5 flex items-center justify-between shadow-md hover:opacity-95 transition-opacity"
        >
          <div className="flex items-center gap-3 min-w-0 text-left">
            <span className="material-symbols-outlined text-[24px] shrink-0" aria-hidden="true">
              smart_toy
            </span>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold">Ask AI Smog Advisor</span>
              <span className="text-xs text-on-primary/90 truncate">
                &ldquo;Should I walk my dog during the 2 PM window?&rdquo;
              </span>
            </div>
          </div>
          <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </div>
    </div>
  );
}
