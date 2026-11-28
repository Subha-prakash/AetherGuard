import { test, expect } from '@playwright/test';

test.describe('AetherGuard End-to-End Journeys', () => {
  test('keyboard navigation, privacy fuzzing, consent, live impact simulator, AI advisor, IAQ, and community swap logging', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Verify consent banner & keyboard-accessible skip link
    const consentBanner = page.getByTestId('consent-banner');
    await expect(consentBanner).toBeVisible();
    await page.keyboard.press('Tab');
    const skipLink = page.locator('a[href="#main-content"]');
    await expect(skipLink).toBeFocused();

    await page.getByTestId('consent-accept-btn').click();
    await expect(consentBanner).toBeHidden();

    // 2. Verify live impact simulator updates when toggling a routine action
    const exposureBefore = await page.getByTestId('impact-exposure-total').textContent();
    await page.getByTestId('toggle-routine-night').click();
    const exposureAfter = await page.getByTestId('impact-exposure-total').textContent();
    expect(Number(exposureAfter)).toBeGreaterThan(Number(exposureBefore));

    // 3. Toggle privacy location fuzzing and check ARIA attribute
    const fuzzBtn = page.getByTestId('privacy-fuzz-toggle');
    await expect(fuzzBtn).toHaveAttribute('aria-pressed', 'true');
    await fuzzBtn.click();
    await expect(fuzzBtn).toHaveAttribute('aria-pressed', 'false');

    // 4. Navigate to GenAI Smog Advisor via keyboard Enter and submit prompt
    const advisorNav = page.getByTestId('desktop-nav-ai-smog-advisor');
    await advisorNav.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('genai-smog-advisor')).toBeVisible();
    await expect(page.getByTestId('advisor-response-region')).toHaveAttribute(
      'aria-live',
      'polite'
    );
    await expect(page.getByTestId('voice-input-btn')).toBeVisible();
    await expect(page.getByTestId('voice-output-btn').first()).toBeVisible();

    await page.getByTestId('ai-prompt-input').fill('Zero-smoke cooking swaps');
    await page.getByTestId('send-prompt-btn').click();
    await expect(page.getByTestId('advisor-comparison-card').first()).toBeVisible({
      timeout: 15000,
    });

    // 5. Navigate to Home IAQ Hub and toggle a task
    await page.getByTestId('desktop-nav-home-iaq-hub').click();
    await expect(page.getByTestId('indoor-iaq-hub')).toBeVisible();
    const hackBtn = page.getByTestId('toggle-hack-lv-2');
    await expect(hackBtn).toHaveAttribute('aria-pressed', 'false');
    await hackBtn.click();
    await expect(hackBtn).toHaveAttribute('aria-pressed', 'true');

    // 6. Navigate to Community Action Hub and log a swap updating personal & neighborhood totals
    await page.getByTestId('desktop-nav-community-impact').click();
    await expect(page.getByTestId('community-action-hub')).toBeVisible();
    await page.getByTestId('log-community-swap-btn').click();
    await expect(page.getByTestId('community-benefit-banner')).toBeVisible();
    await expect(page.getByTestId('community-active-homes')).toContainText('3,421');
  });

  test('mobile viewport (375x812) responsiveness and bottom navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    await expect(page.getByTestId('hyperlocal-command-dashboard')).toBeVisible();
    await page.getByTestId('mobile-nav-community-impact').click();
    await expect(page.getByTestId('community-action-hub')).toBeVisible();
  });
});
