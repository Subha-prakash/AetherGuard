import { useState } from 'react';
import { TopStatusBar } from './components/layout/TopStatusBar';
import { HyperlocalDashboard } from './components/dashboard/HyperlocalDashboard';
import { GenAISmogAdvisor } from './components/advisor/GenAISmogAdvisor';
import { IndoorAirQualityHub } from './components/iaq/IndoorAirQualityHub';
import { CommunityActionHub } from './components/community/CommunityActionHub';
import { useAirQuality } from './hooks/useAirQuality';
import { useLocalProfile } from './hooks/useLocalProfile';
import type { ActiveTab } from './types/aetherguard';

const MOBILE_NAV: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'command-dashboard', label: 'Command', icon: 'speed' },
  { id: 'ai-smog-advisor', label: 'AI Advisor', icon: 'auto_awesome' },
  { id: 'home-iaq-hub', label: 'Home IAQ', icon: 'shield_with_house' },
  { id: 'community-impact', label: 'Community', icon: 'diversity_3' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('command-dashboard');
  const [emergencyAlertEnabled, setEmergencyAlertEnabled] = useState(true);
  const [pendingAdvisorPrompt, setPendingAdvisorPrompt] = useState<string | null>(null);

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

  const handleAskAdvisorFromDashboard = (prompt: string) => {
    setPendingAdvisorPrompt(prompt);
    setActiveTab('ai-smog-advisor');
  };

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
        onToggleEmergencyAlert={() => setEmergencyAlertEnabled((v) => !v)}
        fuzzEnabled={fuzzEnabled}
        onToggleFuzz={() => setFuzzEnabled((v) => !v)}
      />

      {/* Explicit Consent Banner before saving household profile to localStorage */}
      {consentStatus === 'pending' && (
        <aside
          aria-label="Privacy and Local Storage Consent"
          data-testid="consent-banner"
          className="bg-surface-container-high border-b border-outline-variant/60 px-margin-mobile md:px-gutter lg:px-margin py-3"
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-primary shrink-0" aria-hidden="true">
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

      {/* Emergency Smog Alert Banner */}
      {emergencyAlertEnabled && (aqiData?.aqi ?? 0) >= 150 && (
        <div
          role="alert"
          data-testid="emergency-smog-banner"
          className="bg-error-container text-on-error-container px-margin-mobile md:px-gutter lg:px-margin py-2.5 border-b border-error/20"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-error shrink-0" aria-hidden="true">
                warning
              </span>
              <span>
                Winter Inversion Advisory: AQI {aqiData?.aqi} in {aqiData?.neighborhoodName}. Keep
                windows sealed until {aqiData?.goldenWindow}.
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
        {activeTab === 'command-dashboard' && (
          <HyperlocalDashboard
            aqiData={aqiData}
            loading={aqiLoading}
            onRefresh={() => void refresh()}
            onNavigateTab={setActiveTab}
            onAskAdvisor={handleAskAdvisorFromDashboard}
          />
        )}
        {activeTab === 'ai-smog-advisor' && (
          <GenAISmogAdvisor
            profile={profile}
            onUpdateProfile={updateProfile}
            aqiData={aqiData}
            initialPrompt={pendingAdvisorPrompt}
            onClearInitialPrompt={() => setPendingAdvisorPrompt(null)}
          />
        )}
        {activeTab === 'home-iaq-hub' && <IndoorAirQualityHub aqiData={aqiData} />}
        {activeTab === 'community-impact' && <CommunityActionHub />}
      </main>

      {/* Mobile Bottom Tab Bar */}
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
