const {test,expect}=require('@playwright/test');

for(const lang of ['pt','en','es','fr','he'])for(const width of [390,1280]){
  test('Beach map entry '+lang+' '+width,async({page})=>{
    await page.setViewportSize({width,height:844});
    const prefix=lang==='pt'?'':'/'+lang;
    // Confirm the Portuguese entry respects its language even after using English.
    if(lang==='pt'){
      await page.goto('/en/');
      await expect.poll(()=>page.evaluate(()=>currentLang)).toBe('en');
    }
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(prefix+'/praias/',{waitUntil:'domcontentloaded'});
    await expect(page.locator('article[data-spot]')).toHaveCount(23);
    await expect(page.locator('h1')).toContainText(/Ilhabela|איליאבלה/i);
    expect(await page.title()).toMatch(/Ilhabela|איליאבלה/i);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://ilhabelatrip.com'+prefix+'/praias/');
    expect(await page.locator('link[rel="alternate"]').count()).toBe(6);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(2);
    const link=page.locator('a[data-analytics="open_beach_map"]');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href',prefix+'/?view=map&category=praias'+(lang==='pt'?'&lang=pt':''));
    await link.click();
    await expect(page).toHaveURL(/\?view=map&category=praias/);
    await expect.poll(()=>page.evaluate(()=>typeof mapMarkers!=='undefined' && mapMarkers.length===23 && mapMarkers.every(m=>m.options.spotCategory==='praias'))).toBe(true);
    await expect(page.locator('[data-cat="praias"]')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#tab-map')).toHaveClass(/\bactive\b/);
    await expect(page.locator('#spots-grid > .glass-card')).toHaveCount(23);
    await expect(page.locator('#spot-modal')).toBeHidden();
    expect(await page.evaluate(()=>currentLang)).toBe(lang);
    if(lang==='he')await expect(page.locator('html')).toHaveAttribute('dir','rtl');
    await page.locator('[data-cat="all"]').click();
    await expect.poll(()=>page.evaluate(()=>mapMarkers.length)).toBe(50);
    await expect(page.locator('#spots-grid > .glass-card')).toHaveCount(50);
    expect(errors).toEqual([]);
  });
}
