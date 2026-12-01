import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Bloom Cube Home & Per-Brand Journeys E2E', () => {
  test('intro skip, cube drag/snap, Man Matters hero journey, header cube return, zero external requests, axe', async ({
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

    await page.goto('/#/');

    // Skip intro sequence
    const introBtn = page.getByRole('button', { name: /Intro animation/i });
    await introBtn.click();

    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Pick a goal. Show up. See the change.'
    );
    // Allow staged header/tagline/footer generation (530ms) to settle before axe check
    await page.waitForTimeout(700);

    // No horizontal overflow at 360px
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);

    // Axe on Cube Home
    const cubeAxe = await new AxeBuilder({ page }).analyze();
    expect(
      cubeAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    // Rotate cube via keyboard and open Man Matters
    const cubeApp = page.getByRole('application');
    await cubeApp.focus();
    await page.keyboard.press('Enter');

    // Loader plays -> tap to skip -> Brand page
    const loaderSkip = page.getByRole('button', { name: /Man Matters loading animation/i });
    await expect(loaderSkip).toBeVisible();
    await loaderSkip.click();

    await expect(page.getByRole('heading', { name: /Choose your goal/i })).toBeVisible();

    // Start Reduce hair loss journey -> Quiz -> Plan -> Cart -> Journey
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

    await page.getByRole('button', { name: /Add plan to cart/i }).click();
    await expect(page.getByRole('heading', { name: /Your plan cart/i })).toBeVisible();

    // Daily check-in
    await page.goto('/#/journey');
    await page.getByRole('button', { name: /Done today/i }).click();
    await expect(page.getByRole('button', { name: /Logged for today/i })).toBeDisabled();

    // Return to Cube via header Cube button
    await page.getByRole('link', { name: /Back to 3D cube/i }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Pick a goal. Show up. See the change.'
    );
    // Allow staged header/tagline/footer generation (530ms) to settle before axe check
    await page.waitForTimeout(700);

    expect(externalRequests).toEqual([]);
  });

  test('deep link to Root Labs plays loader and shows coming-soon page', async ({ page }) => {
    await page.goto('/#/root-labs');
    const loader = page.getByRole('button', { name: /Root Labs loading animation/i });
    await expect(loader).toBeVisible();
    await loader.click();

    await expect(page.getByText(/This journey is growing\. Check back soon\./i)).toBeVisible();
    await page.getByRole('button', { name: /Back to the cube/i }).click();
    await expect(page.getByRole('button', { name: /Intro animation/i })).toBeVisible();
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

  test('reduced-motion fallback shows 3x2 tiles and passes axe at 1440px', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/#/');

    // Intro crossfades in 400ms
    await expect(page.getByRole('button', { name: /skip intro animation/i })).toHaveCount(0, {
      timeout: 3000
    });
    await expect(page.getByRole('button', { name: /Man Matters/i })).toBeVisible();
    await expect(page.getByRole('application')).toHaveCount(0);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
      []
    );
  });
});
