import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { TopStatusBar } from './components/layout/TopStatusBar';
import { HyperlocalDashboard } from './components/dashboard/HyperlocalDashboard';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AQI_THRESHOLDS } from './constants/airQuality';
import { useAirQuality } from './hooks/useAirQuality';
import { useLocalProfile } from './hooks/useLocalProfile';
import type { ActiveTab } from './types/aetherguard';
import {
  BASE_ROUTINE_ACTIONS,
  calculateCumulativeImpact,
  type AcceptedSwapItem,
} from './utils/impactCalculator';

const GenAISmogAdvisor = lazy(() =>
  import('./components/advisor/GenAISmogAdvisor').then((m) => ({ default: m.GenAISmogAdvisor }))
);
const IndoorAirQualityHub = lazy(() =>
  import('./components/iaq/IndoorAirQualityHub').then((m) => ({ default: m.IndoorAirQualityHub }))
);
const CommunityActionHub = lazy(() =>
  import('./components/community/CommunityActionHub').then((m) => ({
    default: m.CommunityActionHub,
  }))
);

const MOBILE_NAV: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'command-dashboard', label: 'Command', icon: 'speed' },
  { id: 'ai-smog-advisor', label: 'AI Advisor', icon: 'auto_awesome' },
  { id: 'home-iaq-hub', label: 'Home IAQ', icon: 'shield_with_house' },
  { id: 'community-impact', label: 'Community', icon: 'diversity_3' },
];

function PanelSkeleton() {
  return (
    <div
      data-testid="panel-lazy-skeleton"
      aria-busy="true"
      aria-label="Loading panel"
      className="min-h-[420px] rounded-2xl bg-surface-container-lowest border border-outline-variant/40 p-space-lg animate-pulse flex flex-col gap-4"
    >
      <div className="h-6 w-56 bg-surface-container-high rounded" />
      <div className="h-36 w-full bg-surface-container-low rounded-xl" />
      <div className="h-36 w-full bg-surface-container-low rounded-xl" />
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('command-dashboard');
  const [emergencyAlertEnabled, setEmergencyAlertEnabled] = useState(true);
  const [pendingAdvisorPrompt, setPendingAdvisorPrompt] = useState<string | null>(null);
  const [completedRoutineIds, setCompletedRoutineIds] = useState<Set<string>>(
    () => new Set(BASE_ROUTINE_ACTIONS.slice(0, 3).map((a) => a.id))
  );
  const [acceptedSwaps, setAcceptedSwaps] = useState<AcceptedSwapItem[]>([]);

  const {
    data: aqiData,
    loading: aqiLoading,
    neighborhoods,
    selectedNeighborhoodId,
    setSelectedNeighborhoodId,
    fuzzEnabled,
    setFuzzEnabled,
    refresh,
  } = useAirQuality();

  const { profile, updateProfile, consentStatus, grantConsent, declineConsent } = useLocalProfile();

  const handleAskAdvisorFromDashboard = useCallback((prompt: string) => {
    setPendingAdvisorPrompt(prompt);
    setActiveTab('ai-smog-advisor');
  }, []);

  const handleToggleEmergencyAlert = useCallback(() => {
    setEmergencyAlertEnabled((v) => !v);
  }, []);

  const handleToggleFuzz = useCallback(() => {
    setFuzzEnabled((v) => !v);
  }, [setFuzzEnabled]);

  const handleToggleRoutineAction = useCallback((id: string) => {
    setCompletedRoutineIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleToggleAcceptSwap = useCallback((swap: AcceptedSwapItem) => {
    setAcceptedSwaps((prev) => {
      const exists = prev.some((item) => item.id === swap.id);
      return exists ? prev.filter((item) => item.id !== swap.id) : [...prev, swap];
    });
  }, []);

  const acceptedSwapIds = useMemo(() => new Set(acceptedSwaps.map((s) => s.id)), [acceptedSwaps]);

  const impactSummary = useMemo(
    () => calculateCumulativeImpact(completedRoutineIds, acceptedSwaps, aqiData?.aqi ?? 168),
    [completedRoutineIds, acceptedSwaps, aqiData?.aqi]
  );

  const handleClearInitialPrompt = useCallback(() => {
    setPendingAdvisorPrompt(null);
  }, []);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 bg-primary text-on-primary px-4 py-2 rounded-lg font-semibold text-sm shadow-lg"
      >
        Skip to main content
      </a>

      <TopStatusBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        aqiData={aqiData}
        neighborhoods={neighborhoods}
        selectedNeighborhoodId={selectedNeighborhoodId}
        onSelectNeighborhood={setSelectedNeighborhoodId}
        emergencyAlertEnabled={emergencyAlertEnabled}
        onToggleEmergencyAlert={handleToggleEmergencyAlert}
        fuzzEnabled={fuzzEnabled}
        onToggleFuzz={handleToggleFuzz}
      />

      {consentStatus === 'pending' && (
        <aside
          aria-label="Privacy and Local Storage Consent"
          data-testid="consent-banner"
          className="bg-surface-container-high border-b border-outline-variant/60 px-margin-mobile md:px-gutter lg:px-margin py-3"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-on-surface">
              <span
                className="material-symbols-outlined text-[20px] text-primary shrink-0"
                aria-hidden="true"
              >
                shield_lock
              </span>
              <p className="leading-relaxed">
                <strong>Privacy First:</strong> Allow AetherGuard to save your household sensitivity
                profile locally in your browser? Coordinates remain fuzzed to ±500m and are never
                sold or shared.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="consent-decline-btn"
                onClick={declineConsent}
                className="min-h-[44px] px-3.5 rounded-lg bg-surface-container-lowest text-on-surface text-xs font-semibold border border-outline-variant"
              >
                Session Only
              </button>
              <button
                type="button"
                data-testid="consent-accept-btn"
                onClick={grantConsent}
                className="min-h-[44px] px-4 rounded-lg bg-primary text-on-primary text-xs font-bold"
              >
                Save Locally
              </button>
            </div>
          </div>
        </aside>
      )}

      {emergencyAlertEnabled && (aqiData?.aqi ?? 0) >= AQI_THRESHOLDS.EMERGENCY_ALERT_MIN && (
        <div
          role="alert"
          data-testid="emergency-smog-banner"
          className="bg-error-container text-on-error-container px-margin-mobile md:px-gutter lg:px-margin py-2.5 border-b border-error/20"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[18px] text-error shrink-0"
                aria-hidden="true"
              >
                warning
              </span>
              <span>
                Winter Inversion Advisory: AQI {aqiData?.aqi} in {aqiData?.neighborhoodName} (
                {aqiData?.smogContext}). Keep windows sealed until {aqiData?.goldenWindow}.
              </span>
            </div>
          </div>
        </div>
      )}

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-7xl mx-auto px-margin-mobile md:px-gutter lg:px-margin py-6 pb-24 md:pb-10 focus:outline-none"
      >
        <ErrorBoundary>
          <Suspense fallback={<PanelSkeleton />}>
            {activeTab === 'command-dashboard' && (
              <HyperlocalDashboard
                aqiData={aqiData}
                loading={aqiLoading}
                onRefresh={handleRefresh}
                onNavigateTab={setActiveTab}
                onAskAdvisor={handleAskAdvisorFromDashboard}
                completedRoutineIds={completedRoutineIds}
                onToggleRoutineAction={handleToggleRoutineAction}
                impactSummary={impactSummary}
              />
            )}
            {activeTab === 'ai-smog-advisor' && (
              <GenAISmogAdvisor
                profile={profile}
                onUpdateProfile={updateProfile}
                aqiData={aqiData}
                initialPrompt={pendingAdvisorPrompt}
                onClearInitialPrompt={handleClearInitialPrompt}
                acceptedSwapIds={acceptedSwapIds}
                onToggleAcceptSwap={handleToggleAcceptSwap}
              />
            )}
            {activeTab === 'home-iaq-hub' && <IndoorAirQualityHub aqiData={aqiData} />}
            {activeTab === 'community-impact' && <CommunityActionHub />}
          </Suspense>
        </ErrorBoundary>
      </main>

      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-outline-variant/60 shadow-[0_-2px_12px_rgba(0,0,0,0.05)]"
      >
        <div className="max-w-md mx-auto flex items-center justify-around h-16 px-1">
          {MOBILE_NAV.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`mobile-nav-${item.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] gap-0.5 rounded-lg transition-colors ${
                  isActive ? 'text-primary font-bold' : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="text-[10px] font-semibold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
