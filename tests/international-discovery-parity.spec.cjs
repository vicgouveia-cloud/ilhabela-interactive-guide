const {test,expect}=require('@playwright/test');
for(const lang of ['en','es','fr','he'])for(const width of [390,1280]){
  test('Discovery hub '+lang+' '+width,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.goto('/'+lang+'/o-que-fazer/',{waitUntil:'domcontentloaded'});
    const jump=page.locator('nav.jump');
    await expect(jump).toBeVisible();
    await expect(jump.locator('a')).toHaveCount(8);
    await expect(page.locator('article[data-spot]')).toHaveCount(50);
    await expect(page.locator('main section')).toHaveCount(8);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(2);
    await jump.locator('a[href="#mirantes"]').click();
    await expect(page).toHaveURL(/#mirantes$/);
    const attraction=page.locator('section#mirantes article[data-spot]').first();
    const cta=attraction.locator('a[data-analytics="add_trip"]');
    const trip=await cta.getAttribute('href');
    expect(trip).toMatch(new RegExp('^/'+lang+'/[?]spot=[^&]+&add=trip$'));
    await cta.click();
    const id=new URL(trip,'https://ilhabelatrip.com').searchParams.get('spot');
    await expect.poll(()=>page.evaluate(id=>typeof isSpotInTrip==='function'&&isSpotInTrip(id),id)).toBe(true);
  });
}
