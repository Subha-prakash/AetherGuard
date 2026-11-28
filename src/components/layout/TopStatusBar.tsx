import { memo } from 'react';
import type { ActiveTab, LiveAqiData, NeighborhoodOption } from '../../types/aetherguard';
import { AqiBadge } from '../ui/AqiBadge';

interface TopStatusBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  aqiData: LiveAqiData | null;
  neighborhoods: NeighborhoodOption[];
  selectedNeighborhoodId: string;
  onSelectNeighborhood: (id: string) => void;
  emergencyAlertEnabled: boolean;
  onToggleEmergencyAlert: () => void;
  fuzzEnabled: boolean;
  onToggleFuzz: () => void;
}

const TAB_SUBTITLES: Record<ActiveTab, string> = {
  'command-dashboard': 'Command Dashboard',
  'ai-smog-advisor': 'AI Smog Advisor',
  'home-iaq-hub': 'Home IAQ Hub',
  'community-impact': 'Community Impact',
};

const NAV_ITEMS: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'command-dashboard', label: 'Command', icon: 'speed' },
  { id: 'ai-smog-advisor', label: 'AI Advisor', icon: 'auto_awesome' },
  { id: 'home-iaq-hub', label: 'Home IAQ', icon: 'shield_with_house' },
  { id: 'community-impact', label: 'Community', icon: 'diversity_3' },
];

function DesktopNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: ActiveTab;
  onSelectTab: (t: ActiveTab) => void;
}) {
  return (
    <nav
      aria-label="Primary"
      className="hidden md:flex items-center gap-1 bg-surface-container-low p-1 rounded-xl"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            data-testid={`desktop-nav-${item.id}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelectTab(item.id)}
            className={`min-h-[44px] px-3.5 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-colors ${
              isActive
                ? 'bg-surface-container-lowest text-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container/70'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function PrivacyFuzzButton({
  lat,
  lng,
  fuzzEnabled,
  onToggleFuzz,
}: {
  lat: number;
  lng: number;
  fuzzEnabled: boolean;
  onToggleFuzz: () => void;
}) {
  const pillStyle = fuzzEnabled
    ? 'bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/30'
    : 'bg-surface-container-high text-on-surface-variant';

  return (
    <button
      type="button"
      data-testid="privacy-fuzz-toggle"
      aria-pressed={fuzzEnabled}
      onClick={onToggleFuzz}
      className={`min-h-[44px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${pillStyle}`}
    >
      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
        {fuzzEnabled ? 'verified_user' : 'location_on'}
      </span>
      <span>{fuzzEnabled ? `Privacy Fuzz: ±500m (${lat}, ${lng})` : 'Exact Pin Active'}</span>
    </button>
  );
}

function TelemetrySourceMeta({
  inversionActive,
  source,
}: {
  inversionActive: boolean;
  source: string;
}) {
  const inversionText = inversionActive ? 'Inversion Active' : 'Air Mixing Clear';
  const sourceLabel = source === 'mock' ? 'Simulated Telemetry' : source;

  return (
    <div className="flex items-center gap-2 text-xs text-on-surface-variant font-medium">
      <span className="inline-flex items-center gap-1">
        <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
          layers
        </span>
        {inversionText}
      </span>
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">Source: {sourceLabel}</span>
    </div>
  );
}

function LocationPrivacyBar({
  aqiData,
  neighborhoods,
  selectedNeighborhoodId,
  onSelectNeighborhood,
  fuzzEnabled,
  onToggleFuzz,
}: {
  aqiData: LiveAqiData | null;
  neighborhoods: NeighborhoodOption[];
  selectedNeighborhoodId: string;
  onSelectNeighborhood: (id: string) => void;
  fuzzEnabled: boolean;
  onToggleFuzz: () => void;
}) {
  const coords = aqiData ? aqiData.coordinates : { lat: 28.61, lng: 77.21 };
  const inversionActive = aqiData ? aqiData.inversionActive : true;
  const source = aqiData ? aqiData.source : 'Live';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-outline-variant/40">
      <div className="flex items-center gap-2 flex-wrap">
        <label htmlFor="neighborhood-select" className="visually-hidden">
          Select neighborhood
        </label>
        <div className="inline-flex items-center gap-1.5 bg-surface-container rounded-full px-3 min-h-[44px]">
          <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
            near_me
          </span>
          <select
            id="neighborhood-select"
            data-testid="neighborhood-selector"
            value={selectedNeighborhoodId}
            onChange={(e) => onSelectNeighborhood(e.target.value)}
            className="bg-transparent text-xs font-semibold text-on-surface pr-2 py-2 focus:outline-none cursor-pointer"
          >
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} ({n.district})
              </option>
            ))}
          </select>
        </div>

        <PrivacyFuzzButton
          lat={coords.lat}
          lng={coords.lng}
          fuzzEnabled={fuzzEnabled}
          onToggleFuzz={onToggleFuzz}
        />
      </div>

      <TelemetrySourceMeta inversionActive={inversionActive} source={source} />
    </div>
  );
}

/**
 * Sticky global status header with live AQI badge, desktop tab bar, neighborhood selector,
 * emergency smog alert toggle, and privacy fuzzing indicator.
 */
export const TopStatusBar = memo(function TopStatusBar(props: TopStatusBarProps) {
  const { activeTab, onSelectTab, aqiData, emergencyAlertEnabled, onToggleEmergencyAlert } = props;

  return (
    <header className="sticky top-0 inset-x-0 z-40 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/60 shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div className="max-w-7xl mx-auto px-margin-mobile md:px-gutter lg:px-margin py-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-on-primary shadow-sm shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[22px]">shield_with_heart</span>
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg text-on-surface tracking-tight leading-none">
                  AetherGuard
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-container/15 text-tertiary text-[10px] font-bold tracking-wider">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"
                    aria-hidden="true"
                  />
                  AI LIVE
                </span>
              </div>
              <span className="text-xs font-medium text-on-surface-variant truncate">
                {TAB_SUBTITLES[activeTab]}
              </span>
            </div>
          </div>

          <DesktopNav activeTab={activeTab} onSelectTab={onSelectTab} />

          <div className="flex items-center gap-2 shrink-0">
            <AqiBadge aqi={aqiData ? aqiData.aqi : 168} testId="top-aqi-badge" />
            <button
              type="button"
              data-testid="emergency-alert-toggle"
              aria-pressed={emergencyAlertEnabled}
              aria-label={
                emergencyAlertEnabled
                  ? 'Disable emergency smog alerts'
                  : 'Enable emergency smog alerts'
              }
              onClick={onToggleEmergencyAlert}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-full font-semibold text-xs flex items-center gap-1.5 transition-colors ${
                emergencyAlertEnabled
                  ? 'bg-error text-on-error shadow-sm'
                  : 'bg-surface-container text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {emergencyAlertEnabled ? 'notifications_active' : 'notifications_off'}
              </span>
              <span className="hidden sm:inline">
                {emergencyAlertEnabled ? 'Smog Alert On' : 'Alert Off'}
              </span>
            </button>
          </div>
        </div>

        <LocationPrivacyBar
          aqiData={aqiData}
          neighborhoods={props.neighborhoods}
          selectedNeighborhoodId={props.selectedNeighborhoodId}
          onSelectNeighborhood={props.onSelectNeighborhood}
          fuzzEnabled={props.fuzzEnabled}
          onToggleFuzz={props.onToggleFuzz}
        />
      </div>
    </header>
  );
});
