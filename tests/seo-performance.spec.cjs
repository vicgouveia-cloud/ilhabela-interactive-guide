const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const files=['translations.js','data.js','additional-spots.js','attraction-photos.js','responsive-images.js','app.js','multimodal.js','planner.js','offline-trip.js'];
for(const width of [390,1440])test(`performance comparison at ${width}`,async({browser},info)=>{
  test.setTimeout(120000);
  // Benchmark the identical current UI with unminified vs built scripts. A frozen older
  // HTML document paired with current JavaScript holds obsolete controls and translation
  // keys and no longer measures the current product.
  const html=fs.readFileSync('index.html','utf8');
  let baseline=html;
  for(const file of files){
    const built='/assets/build/'+file;
    expect(baseline).toContain(built);
    baseline=baseline.replace(built,'/'+file);
  }
  const measurements=[];
  for(const original of [true,false]){
    const context=await browser.newContext({viewport:{width,height:900},locale:'pt-BR'});
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    if(original)await page.route('http://127.0.0.1:4173/',route=>route.fulfill({contentType:'text/html',body:baseline}));
    await page.goto('http://127.0.0.1:4173/');
    await page.waitForFunction(()=>map&&mapMarkers.length===50);
    expect(errors).toEqual([]);
    expect(await page.locator('#spots-grid .attraction-card-details').count()).toBe(50);
    const result=await page.evaluate(()=>({domContentLoaded:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,firstContentfulPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,scriptResources:performance.getEntriesByType('resource').filter(r=>r.initiatorType==='script').length}));
    measurements.push({variant:original?'unminified':'optimized',...result});await context.close();
  }
  const raw=files.reduce((sum,f)=>sum+fs.statSync(f).size,0),minified=files.reduce((sum,f)=>sum+fs.statSync('assets/build/'+f).size,0);
  expect(minified).toBeLessThan(raw);
  fs.writeFileSync(info.outputPath('performance.json'),JSON.stringify({width,rawScriptBytes:raw,minifiedScriptBytes:minified,measurements},null,2));
});
