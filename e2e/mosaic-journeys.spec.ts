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

    // Wait for single-cube assembly + stretch + UI generation
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Pick a goal. Show up. See the change.',
      { timeout: 4000 }
    );
    await page.waitForTimeout(800);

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

    // Snap to Man Matters and click the front image face directly with pointer
    const cubeApp = page.getByRole('application');
    await cubeApp.focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(450);
    await cubeApp.getByRole('button', { name: /Man Matters/i }).click({ force: true });

    // Loader plays -> tap to skip -> Brand page
    const loaderSkip = page.getByRole('button', { name: /Man Matters loading animation/i });
    await expect(loaderSkip).toBeVisible();
    await loaderSkip.click();

    await expect(page.getByRole('heading', { level: 1, name: 'Man Matters' })).toBeVisible();

    // Verify Man Matters hair-loss quiz -> Plan -> Cart -> Journey parity
    await page.goto('/#/quiz?brand=man-matters&goal=hair-loss');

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

    // Open 3D Cube overlay via header Switch button
    await page.getByRole('button', { name: /Switch brand/i }).click();
    const switchDialog = page.getByRole('dialog', { name: /Switch brand/i });
    await expect(switchDialog.getByRole('application')).toBeVisible();
    await switchDialog.getByRole('button', { name: 'Close brand switcher', exact: true }).click();
    await expect(switchDialog).toHaveCount(0);

    expect(externalRequests).toEqual([]);
  });

  test('clicking Be Bodywise face after rotating opens Be Bodywise page reliably', async ({
    page
  }) => {
    await page.goto('/#/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Pick a goal. Show up. See the change.',
      { timeout: 4000 }
    );
    const cubeApp = page.getByRole('application');
    await cubeApp.focus();
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(700);
    await cubeApp.getByRole('button', { name: /Be Bodywise/i }).click({ force: true });

    const loader = page.getByRole('button', { name: /Be Bodywise loading animation/i });
    await expect(loader).toBeVisible();
    await loader.click();
    await expect(page.getByRole('heading', { level: 1, name: /Let’s prep you/i })).toBeVisible();

    // Complete interactive onboarding (Gender -> Age 18+ -> Name -> Track)
    await page.getByRole('radio', { name: /Woman/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByLabel(/How do I call you\?/i).fill('Maya');
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Start Skin quiz/i }).click();

    for (let i = 0; i < 6; i++) {
      // Handle optional Myth or fact micro-moment if shown
      const mythHeading = page.getByText(/5-second Myth or fact/i);
      if (await mythHeading.isVisible()) {
        await page.getByRole('button', { name: /Skip|Continue quiz/i }).click();
      }
      const textBox = page.locator('main textarea');
      if (await textBox.isVisible()) {
        await textBox.fill('Mild breakouts in humid weather');
      } else {
        await page.locator('main button.w-full').first().click();
      }
      const nextBtn = page.getByRole('button', { name: /^(Next|Continue)$/ });
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
      }
    }

    const pngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    await page.getByLabel(/Take or upload Week 0 photo/i).setInputFiles({
      name: 'week0.png',
      mimeType: 'image/png',
      buffer: Buffer.from(pngBase64, 'base64')
    });
    await page.getByRole('button', { name: /Save Week 0 photo/i }).click();
    await page.getByRole('button', { name: /Proceed to chat with specialist/i }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: /Be Bodywise Specialist/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Yes, I own some/i }).click();
    await page.getByLabel(/Product serial number/i).fill('BW-101');
    await page.getByRole('button', { name: /Verify & update cart/i }).click();
    await page.getByRole('button', { name: /View plan & cart/i }).click();

    await expect(
      page.getByRole('heading', { level: 1, name: /Your draft routine/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Start daily routine/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Today’s routine/i })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const steps = page.getByRole('checkbox');
    const stepCount = await steps.count();
    for (let s = 0; s < stepCount; s++) {
      await steps.nth(s).click();
    }
    await expect(page.getByRole('button', { name: /Done for today/i })).toBeDisabled();
  });

  test('deep link to Root Labs plays loader and shows coming-soon page', async ({ page }) => {
    await page.goto('/#/root-labs');
    const loader = page.getByRole('button', { name: /Root Labs loading animation/i });
    await expect(loader).toBeVisible();
    await loader.click();

    await expect(page.getByText(/This journey is growing\. Check back soon\./i)).toBeVisible();
    await page.getByRole('button', { name: /Back to the cube/i }).click();
    await expect(page.getByRole('application')).toBeVisible({ timeout: 3000 });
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

    await expect(page.getByRole('button', { name: /Man Matters/i })).toBeVisible();
    await expect(page.getByRole('application')).toHaveCount(0);

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual(
      []
    );
  });
});
