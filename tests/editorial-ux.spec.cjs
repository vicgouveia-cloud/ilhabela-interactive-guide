const {test, expect} = require('@playwright/test');

test.describe('Editorial visual continuity and initial international Services copy', () => {
  test('Mobile editorial pages keep readable headers, buttons and a bounded layout', async ({page}) => {
    await page.setViewportSize({width:390,height:844});
    for(const route of ['/o-que-fazer/','/praias/','/roteiros/2-dias/','/lugares/praia-do-juliao/','/he/o-que-fazer/']) {
      await page.goto(route, {waitUntil:'domcontentloaded'});
      // Attraction source HTML remains frozen; its existing contact.css
      // supplies matching scoped visual styling without editing the page.
      if (route.includes('/lugares/')) {
        await expect(page.locator('body.editorial-shell')).toHaveCount(0);
      } else {
        await expect(page.locator('body.editorial-shell')).toHaveCount(1);
      }
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('main')).toBeVisible();
      const metrics=await page.evaluate(()=>{
        const header=document.querySelector('body > header');
        const headerStyle=getComputedStyle(header);
        return {viewport:window.innerWidth,headerWidth:header.getBoundingClientRect().width,
                border:headerStyle.borderBottomWidth,overflow:document.documentElement.scrollWidth-window.innerWidth};
      });
      expect(metrics.headerWidth).toBeGreaterThanOrEqual(380);
      expect(metrics.headerWidth).toBeLessThanOrEqual(392);
      expect(metrics.border).not.toBe('0px');
      expect(metrics.overflow).toBeLessThanOrEqual(2);
    }
  });

  for(const [locale,expected] of [
    ['en','What are you looking for?'],
    ['es','¿Qué estás buscando?'],
    ['fr','Que recherchez-vous ?'],
    ['he','מה אתם מחפשים?']
  ]) {
    test('Services initial HTML translated before interactive re-render: '+locale,async ({page})=>{
      await page.route('**/assets/build/services-directory.js*',route=>route.abort());
      await page.goto('/'+locale+'/servicos/', {waitUntil:'domcontentloaded'});
      await expect(page.locator('#services-category-label')).toHaveText(expected);
      await expect(page.locator('#services-refinement-title')).not.toHaveText('Refine sua busca');
      await expect(page.locator('#services-nearby span:last-child')).not.toHaveText('Perto de mim');
      if(locale==='he') await expect(page.locator('html')).toHaveAttribute('dir','rtl');
    });
  }
});
