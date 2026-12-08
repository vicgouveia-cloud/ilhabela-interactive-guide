const {test, expect} = require('@playwright/test');

test.describe('Mobile navigation continuity across five languages', () => {
  test.use({viewport: {width: 390, height: 844}});

  const locales = [
    {lang: 'pt', prefix: ''},
    {lang: 'en', prefix: '/en'},
    {lang: 'es', prefix: '/es'},
    {lang: 'fr', prefix: '/fr'},
    {lang: 'he', prefix: '/he'}
  ];
  for (const {lang, prefix} of locales) {
    test('Service navigation keeps locale and active tab: ' + lang, async ({page}) => {
      await page.goto(prefix + '/servicos/', {waitUntil: 'domcontentloaded'});
      const nav = page.locator('#bottom-nav');
      await expect(nav).toBeVisible();
      await expect(nav.locator('[data-nav-key="services"]')).toHaveAttribute('aria-current', 'page');
      await expect(nav.locator('[data-nav-key="map"]')).toHaveAttribute('href', prefix + '/#map-section');
      await expect(nav.locator('[data-nav-key="explore"]')).toHaveAttribute('href', prefix + '/o-que-fazer/');
      await expect(nav.locator('[data-nav-key="services"]')).toHaveAttribute('href', prefix + '/servicos/');
      await expect(nav.locator('[data-nav-key="trip"]')).toHaveAttribute('href', prefix + '/?view=trip');
      if (lang === 'he') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    });
  }

  test('English services to map preserves language and selected tab', async ({page}) => {
    await page.goto('/en/servicos/', {waitUntil: 'domcontentloaded'});
    await page.locator('#bottom-nav [data-nav-key="map"]').click();
    await expect(page).toHaveURL(/\/en\/#map-section$/);
    await expect(page.locator('#bottom-nav [data-nav-key="map"]')).toHaveAttribute('aria-current', 'page');
  });

  test('Localized trip and map switch without reloading or losing trip', async ({page}) => {
    await page.goto('/en/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => typeof openPlannerSummary === 'function');
    const nav = page.locator('#bottom-nav');
    await nav.locator('[data-nav-key="trip"]').click();
    await expect(page.locator('#planner-modal')).toBeVisible();
    await expect(nav.locator('[data-nav-key="trip"]')).toHaveAttribute('aria-current', 'page');
    await nav.locator('[data-nav-key="map"]').click();
    await expect(page.locator('#planner-modal')).toBeHidden();
    await expect(nav.locator('[data-nav-key="map"]')).toHaveAttribute('aria-current', 'page');
    await expect(page).toHaveURL(/\/en\/$/);
  });

  test('Switching the language updates mobile navigation destinations', async ({page}) => {
    await page.goto('/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => typeof setLanguage === 'function');
    await page.evaluate(() => setLanguage('es'));
    await expect(page.locator('#bottom-nav [data-nav-key="services"]')).toHaveAttribute('href', '/es/servicos/');
    await expect(page.locator('#bottom-nav [data-nav-key="trip"]')).toHaveAttribute('href', '/es/?view=trip');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('Localized desktop header trip opens in place without a reload', async ({page}) => {
    await page.setViewportSize({width: 1440, height: 900});
    await page.goto('/fr/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => typeof openPlannerSummary === 'function');
    await expect(page.locator('header a[href="/fr/?view=trip"]')).toHaveCount(1);
    await page.locator('header a[href="/fr/?view=trip"]').click();
    await expect(page.locator('#planner-modal')).toBeVisible();
    await expect(page).toHaveURL(/\/fr\/$/);
  });
});
