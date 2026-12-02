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

    // Complete interactive onboarding (Gender -> Age 18+ -> Name -> Mandatory Photo -> Track)
    await page.getByRole('radio', { name: /Woman/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByLabel(/How do I call you\?/i).fill('Maya');
    await page.getByRole('button', { name: /Continue/i }).click();

    const facePng = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 320;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#dcd6ce';
      ctx.fillRect(0, 0, 320, 320);
      ctx.fillStyle = '#a67b5b';
      ctx.beginPath();
      ctx.ellipse(160, 160, 80, 105, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222222';
      ctx.fillRect(120, 130, 22, 12);
      ctx.fillRect(178, 130, 22, 12);
      ctx.fillRect(154, 155, 12, 30);
      ctx.fillRect(138, 208, 44, 10);
      return c.toDataURL('image/png');
    });
    const faceBuffer = Buffer.from(facePng.split(',')[1]!, 'base64');
    await page
      .getByLabel(/Or upload a clear front photo instead/i)
      .setInputFiles({ name: 'front.png', mimeType: 'image/png', buffer: faceBuffer });
    await page.getByRole('button', { name: /Save profile picture & baseline/i }).click();
    await page.getByRole('button', { name: /Start Skin quiz/i }).click();

    // Conversational intake (scripted dialogue graph; age, track & Week 0 photo already set)
    await page.getByRole('button', { name: /Acne and post-blemish marks/i }).click();
    await page.getByRole('button', { name: /None of these apply/i }).click();
    await page.getByRole('button', { name: /I already have products/i }).click();
    await page.getByRole('button', { name: /Shiny or oily all over/i }).click();
    await page.getByRole('button', { name: /Rarely — tolerates most formulas/i }).click();
    await page.getByRole('button', { name: /Minimal/i }).click();
    await page.getByRole('button', { name: /That’s all/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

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
    await page.getByRole('button', { name: /Change my mind/i }).click();
    await page.getByRole('button', { name: /^Mix/i }).click();
    await expect(page.getByText(/Preview changes before applying/i)).toBeVisible();
    await page.getByRole('button', { name: /Cancel/i }).click();

    await page.getByRole('button', { name: /Start my routine with what I have/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Today’s routine/i })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const steps = page.getByRole('checkbox');
    const stepCount = await steps.count();
    for (let s = 0; s < stepCount; s++) {
      await steps.nth(s).scrollIntoViewIfNeeded();
      await steps.nth(s).click({ force: true });
    }
    await expect(page.getByRole('button', { name: /Done for today/i })).toBeDisabled();
  });

  test('Be Bodywise track-only mode shows zero product suggestions or cart and handles runs-low', async ({
    page
  }) => {
    // Locked before baseline photo is taken
    await page.goto('/#/be-bodywise/today');
    await expect(
      page.getByRole('heading', { name: /Baseline photo required to unlock/i })
    ).toBeVisible();
    await page.getByRole('button', { name: /Take baseline photo/i }).click();

    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Skip for now/i }).click();

    const facePng = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 320;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#dcd6ce';
      ctx.fillRect(0, 0, 320, 320);
      ctx.fillStyle = '#a67b5b';
      ctx.beginPath();
      ctx.ellipse(160, 160, 80, 105, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222222';
      ctx.fillRect(120, 130, 22, 12);
      ctx.fillRect(178, 130, 22, 12);
      ctx.fillRect(154, 155, 12, 30);
      ctx.fillRect(138, 208, 44, 10);
      return c.toDataURL('image/png');
    });
    const faceBuffer = Buffer.from(facePng.split(',')[1]!, 'base64');
    await page
      .getByLabel(/Or upload a clear front photo instead/i)
      .setInputFiles({ name: 'front.png', mimeType: 'image/png', buffer: faceBuffer });
    await page.getByRole('button', { name: /Save profile picture & baseline/i }).click();
    await page.getByRole('button', { name: /Start Skin quiz/i }).click();

    await page.getByRole('button', { name: /Acne and post-blemish marks/i }).click();
    await page.getByRole('button', { name: /None of these apply/i }).click();
    await page.getByRole('button', { name: /Just track my routine/i }).click();
    await page.getByRole('button', { name: /Shiny or oily all over/i }).click();
    await page.getByRole('button', { name: /Rarely — tolerates most formulas/i }).click();
    await page.getByRole('button', { name: /Minimal/i }).click();

    // Add a low product on shelf
    await page.getByLabel(/Owned product name/i).fill('My Gentle Wash');
    await page.getByLabel(/How much is left/i).selectOption('low');
    await page.getByRole('button', { name: /Add to shelf/i }).click();
    await page.getByRole('button', { name: /That’s all/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.goto('/#/be-bodywise/plan');
    await expect(
      page.getByRole('heading', { level: 1, name: /Your draft routine/i })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Add the suggested items to my cart/i })
    ).toHaveCount(0);
    await expect(page.getByText(/Optional suggested items total/i)).toHaveCount(0);

    await page.getByRole('button', { name: /Just track my streak/i }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Today’s routine/i })).toBeVisible();
    await expect(page.getByText(/My Gentle Wash may run out/i)).toBeVisible();
    await page.getByRole('button', { name: /I’m done with this product/i }).click();
    await expect(page.getByText(/My Gentle Wash may run out/i)).toHaveCount(0);

    const todayAxe = await new AxeBuilder({ page }).analyze();
    expect(
      todayAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);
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

  test('Be Bodywise same-person check: mandatory enrol, upload MATCH, delete-all locks journey, zero external requests, axe', async ({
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

    await page.goto('/#/be-bodywise/start');
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Skip for now/i }).click();

    // Generate a 320x320 synthetic face fixture with clear contrast in the browser
    const syntheticFaceDataUrl = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 320;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#dcd6ce';
      ctx.fillRect(0, 0, 320, 320);
      ctx.fillStyle = '#a67b5b';
      ctx.beginPath();
      ctx.ellipse(160, 160, 80, 105, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222222';
      ctx.fillRect(120, 130, 22, 12);
      ctx.fillRect(178, 130, 22, 12);
      ctx.fillRect(154, 155, 12, 30);
      ctx.fillRect(138, 208, 44, 10);
      return c.toDataURL('image/png');
    });
    const base64 = syntheticFaceDataUrl.split(',')[1]!;
    const faceBuffer = Buffer.from(base64, 'base64');

    await page
      .getByLabel(/Or upload a clear front photo instead/i)
      .setInputFiles({ name: 'front.png', mimeType: 'image/png', buffer: faceBuffer });

    await expect(page.getByRole('heading', { name: /Adjust your profile picture/i })).toBeVisible();
    await page.getByRole('button', { name: /Save profile picture & baseline/i }).click();
    await page.getByRole('button', { name: /Start Skin quiz/i }).click();

    await page.getByRole('button', { name: /Acne and post-blemish marks/i }).click();
    await page.getByRole('button', { name: /None of these apply/i }).click();
    await page.getByRole('button', { name: /Just track my routine/i }).click();
    await page.getByRole('button', { name: /Shiny or oily all over/i }).click();
    await page.getByRole('button', { name: /Rarely — tolerates most formulas/i }).click();
    await page.getByRole('button', { name: /Minimal/i }).click();
    await page.getByRole('button', { name: /That’s all/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();

    await page.goto('/#/be-bodywise/progress');
    await expect(page.getByAltText('Your profile picture')).toBeVisible();

    await page
      .getByLabel(/Upload photo \(device check\)/i)
      .setInputFiles({ name: 'week1.png', mimeType: 'image/png', buffer: faceBuffer });
    await expect(page.getByText(/Looks like you\./i)).toBeVisible();
    await page
      .getByRole('button', { name: /Save (weekly check-in|in-between snap|progress photo)/i })
      .click();
    await expect(page.getByText(/Photo timeline \(2\)/i)).toBeVisible();

    const progressAxe = await new AxeBuilder({ page }).analyze();
    expect(
      progressAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    ).toEqual([]);

    await page.getByRole('button', { name: /Delete my face data/i }).click();
    await page.getByRole('button', { name: /^Confirm delete$/i }).click({ timeout: 10000 });
    await expect(
      page.getByRole('heading', { name: /Baseline photo required to unlock/i })
    ).toBeVisible();
    expect(externalRequests).toEqual([]);
  });
});
