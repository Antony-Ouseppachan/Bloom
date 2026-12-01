import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Mosaic Journeys E2E & Accessibility', () => {
  test('hero journey end-to-end, zero external network calls, and axe checks at 360px', async ({
    page
  }) => {
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://localhost:4173') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        externalRequests.push(url);
      }
    });

    await page.goto('/#/home');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Building habits');
    // Wait for orchestrated load animation (plant + brand cards settle, 650ms) before axe check
    await page.waitForTimeout(750);

    // Verify no horizontal overflow at 360px
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    // Axe on Home
    const homeAxe = await new AxeBuilder({ page }).analyze();
    expect(
      homeAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    // Navigate to Man Matters -> Reduce hair loss -> Quiz -> Plan
    await page.getByRole('button', { name: /Explore Man Matters goals/i }).click();
    await page
      .getByRole('button', { name: /Start this journey/i })
      .first()
      .click();

    await page.getByRole('button', { name: /Early signs/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /3 to 12 months/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /Simple/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /Starter/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /None of these apply/i }).click();
    await page.getByRole('button', { name: 'See my plan' }).click();

    await expect(
      page.getByText(/Draft protocol: to be validated by Mosaic doctors/i)
    ).toBeVisible();
    const planAxe = await new AxeBuilder({ page }).analyze();
    expect(
      planAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    // Add plan to cart
    await page.getByRole('button', { name: /Add plan to cart/i }).click();
    await expect(page.getByRole('heading', { name: /Your plan cart/i })).toBeVisible();

    // Daily check-in on Journey
    await page.goto('/#/journey');
    await page.getByRole('button', { name: /Done today/i }).click();
    await expect(page.getByRole('button', { name: /Logged for today/i })).toBeDisabled();

    const journeyAxe = await new AxeBuilder({ page }).analyze();
    expect(
      journeyAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    expect(externalRequests).toEqual([]);
  });

  test('red-flag answer blocks cart and shows doctor-first screen', async ({ page }) => {
    await page.goto('/#/quiz?brand=man-matters&goal=hair-loss');
    await page.getByRole('button', { name: /Early signs/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /3 to 12 months/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /Simple/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /Starter/i }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: /Sudden or coin-sized/i }).click();
    await page.getByRole('button', { name: 'See my plan' }).click();

    await expect(page.getByRole('heading', { name: /Talk to a doctor first/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Add plan to cart/i })).toHaveCount(0);
  });

  test('sample journey loads, check-up slider works, delete-all removes photos, dark mode works', async ({
    page
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#/home');

    // Verify Bloom branding & zero leftover old-name strings
    await expect(page.locator('body')).not.toContainText('Mosaic Journeys');

    // Toggle dark mode
    await page.getByRole('button', { name: /Switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // Verify Brand Sheet page at #/brand in dark mode + 1440px desktop viewport
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/brand');
    await expect(page.getByRole('heading', { name: /Bloom Identity Sheet/i })).toBeVisible();
    const brandAxe = await new AxeBuilder({ page }).analyze();
    expect(
      brandAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/#/home');

    // Load 45-day sample journey
    await page.getByRole('button', { name: /Try a 45-day sample/i }).click();
    await page.goto('/#/checkup');

    await expect(page.getByLabel(/Before and after comparison slider/i)).toBeVisible();
    const checkupAxe = await new AxeBuilder({ page }).analyze();
    expect(
      checkupAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    // Delete all photos
    await page.getByRole('button', { name: /Delete all photos/i }).click();
    await expect(page.getByLabel(/Before and after comparison slider/i)).toHaveCount(0);
  });
});
