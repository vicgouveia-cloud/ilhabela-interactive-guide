const {test,expect}=require('@playwright/test');

const locales=['pt','en','es','fr','he'];
const feeSource='https://www.ilhabela.sp.gov.br/portal/noticias/0/3/18785/ilhabela-divulga-as-principais-regras-e-orientacoes-para-temporada-de-verao-20262027';
const ferryTitle='Travessia de Balsa São Sebastião–Ilhabela';
const route=(lang,tail)=>(lang==='pt'?'':'/'+lang)+tail;
const farm='/lugares/fazenda-engenho-dagua/';
// Seasonal attraction copy is injected only by export-public.cjs. The default
// local server serves the repo root, while preview and public-root servers
// expose the exported site at its normal public route.
const path=require('node:path');
const servesPublicRoot=process.env.TEST_SITE_DIR &&
  path.resolve(process.env.TEST_SITE_DIR)===path.resolve(__dirname,'../public');
const farmRoute=lang=>(process.env.PREVIEW_URL||servesPublicRoot?'':'/public')+route(lang,farm);
const source=/\/18796\//;
const visitTime=new Date('2026-12-21T12:00:00Z');

for(const [i,lang] of locales.entries()){
  test('Ferry TPA and Natal Luz for '+lang,async({page})=>{
    await page.setViewportSize(i%2 ? {width:1440,height:960}:{width:390,height:844});
    await page.clock.setFixedTime(visitTime);
    await page.goto(route(lang,'/servicos/'),{waitUntil:'domcontentloaded'});
    const fee=page.locator('article').filter({has:page.getByRole('heading',{name:ferryTitle,exact:true})}).locator('[data-ferry-fee]');
    await expect(fee).toBeVisible();
    await expect(fee).toContainText(/48.*30/);
    await expect(fee.getByRole('link')).toHaveAttribute('href',feeSource);
    await expect(page.locator('[data-ferry-fee]')).toHaveCount(1);
    await page.goto(farmRoute(lang),{waitUntil:'domcontentloaded'});
    const visit=page.locator('[data-seasonal-visit]');
    await expect(visit).toBeVisible();
    await expect(visit.getByRole('heading')).toHaveText('Natal Luz 2026/2027');
    await expect(visit).toContainText(/19.*23.*17.*2027.*24.*31/);
    await expect(visit.getByRole('link')).toHaveAttribute('href',source);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(2);
  });
}
test('Natal Luz still shows on the last evening and hides the following day',async({page})=>{
  await page.clock.setFixedTime(new Date('2027-01-18T01:30:00Z'));
  await page.goto(farmRoute('pt'),{waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-seasonal-visit]')).toBeVisible();
  await page.clock.setFixedTime(new Date('2027-01-18T03:00:00Z'));
  await page.reload({waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-seasonal-visit]')).toBeHidden();
  await expect(page.getByRole('heading',{name:'Fazenda Engenho D’Água'})).toBeVisible();
});
test('Natal Luz is visible in the interactive Fazenda card',async({page})=>{
  await page.clock.setFixedTime(visitTime);
  await page.goto('/?spot=fazenda-engenho-dagua',{waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-seasonal-visit]')).toBeVisible();
  await expect(page.locator('[data-seasonal-visit] a')).toHaveAttribute('href',source);
});

