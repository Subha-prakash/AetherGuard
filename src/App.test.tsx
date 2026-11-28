import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import App from './App';

describe('AetherGuard Application', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders the TopStatusBar, consent banner, and HyperlocalDashboard with mock AQI fallback', async () => {
    render(<App />);

    expect(screen.getByTestId('consent-banner')).toBeInTheDocument();
    expect(screen.getByTestId('top-aqi-badge')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByTestId('hyperlocal-command-dashboard')).toBeInTheDocument();
    });

    expect(screen.getByTestId('aqi-numeric-value')).toHaveTextContent('168');
    expect(screen.getByTestId('aqi-severity-pill')).toHaveTextContent('Unhealthy');
    expect(screen.getByTestId('household-impact-simulator')).toBeInTheDocument();
  });

  it('navigates between lazy-loaded tabs and renders GenAISmogAdvisor, IndoorAirQualityHub, and CommunityActionHub', async () => {
    render(<App />);

    fireEvent.click(screen.getByTestId('desktop-nav-ai-smog-advisor'));
    expect(await screen.findByTestId('genai-smog-advisor')).toBeInTheDocument();
    expect(screen.getByTestId('advisor-response-region')).toHaveAttribute('aria-live', 'polite');

    fireEvent.click(screen.getByTestId('desktop-nav-home-iaq-hub'));
    expect(await screen.findByTestId('indoor-iaq-hub')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('room-tab-kitchen'));
    expect(screen.getByTestId('room-panel-kitchen')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('desktop-nav-community-impact'));
    expect(await screen.findByTestId('community-action-hub')).toBeInTheDocument();
  });

  it('toggles neighborhood-level coordinate fuzzing and persists consent when accepted', async () => {
    render(<App />);

    const fuzzBtn = screen.getByTestId('privacy-fuzz-toggle');
    expect(fuzzBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(fuzzBtn);
    expect(fuzzBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByTestId('consent-accept-btn'));
    expect(screen.queryByTestId('consent-banner')).not.toBeInTheDocument();
    expect(localStorage.getItem('aetherguard_storage_consent_v1')).toBe('granted');
  });
});
