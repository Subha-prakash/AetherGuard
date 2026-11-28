import { test, expect } from '@playwright/test';

test.describe('AetherGuard End-to-End Journeys', () => {
  test('privacy fuzzing, consent banner, AI advisor structured card, and IAQ checklist', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Verify consent banner & accept local storage
    const consentBanner = page.getByTestId('consent-banner');
    await expect(consentBanner).toBeVisible();
    await page.getByTestId('consent-accept-btn').click();
    await expect(consentBanner).toBeHidden();

    // 2. Toggle privacy location fuzzing
    const fuzzBtn = page.getByTestId('privacy-fuzz-toggle');
    await expect(fuzzBtn).toHaveAttribute('aria-pressed', 'true');
    await fuzzBtn.click();
    await expect(fuzzBtn).toHaveAttribute('aria-pressed', 'false');

    // 3. Navigate to GenAI Smog Advisor and submit prompt
    await page.getByTestId('desktop-nav-ai-smog-advisor').click();
    await expect(page.getByTestId('genai-smog-advisor')).toBeVisible();

    await page.getByTestId('ai-prompt-input').fill('Zero-smoke cooking swaps');
    await page.getByTestId('send-prompt-btn').click();

    await expect(page.getByTestId('advisor-comparison-card').first()).toBeVisible({
      timeout: 15000,
    });

    // 4. Navigate to Home IAQ Hub and toggle a task
    await page.getByTestId('desktop-nav-home-iaq-hub').click();
    await expect(page.getByTestId('indoor-iaq-hub')).toBeVisible();
    const hackBtn = page.getByTestId('toggle-hack-lv-2');
    await expect(hackBtn).toHaveAttribute('aria-pressed', 'false');
    await hackBtn.click();
    await expect(hackBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('mobile viewport (375x812) responsiveness and bottom navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    await expect(page.getByTestId('hyperlocal-command-dashboard')).toBeVisible();
    await page.getByTestId('mobile-nav-community-impact').click();
    await expect(page.getByTestId('community-action-hub')).toBeVisible();
  });
});
