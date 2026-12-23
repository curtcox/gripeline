// What the Fragment Kit's contract tests need to know about this editor. Build the site first, serve site/_site, then:
// FRAGMENT_KIT_CONTRACT_CONFIG=testing-contract.config.mjs FRAGMENT_KIT_BASE_URL=http://127.0.0.1:8766/editor/ \
//   npx playwright test --config vendor/fragment-kit-v0.12.1/testing/playwright.config.js problem-reports report-error mobile-layout --grep-invert save
// (only the canonical origin may save, so the contracts about a failed or cancelled save can't run here)
import {readFileSync} from 'node:fs';
const settings=JSON.parse(readFileSync(new URL('./fragment-kit.config.json',import.meta.url),'utf8'));
const reporting=new WeakSet();
export default {
  source:text=>'a square "'+text+'"\n',
  ready:'#library-open:not([disabled])',editor:'#source',status:'#status',draftKey:'gripeline:draft',more:'.fk-more',share:'#share',qr:'#qr',
  tabs:['Source','Diagram','Bash','Diagnostics'],cachePrefix:'gripeline-offline-',kitURL:'./vendor/fragment-kit-v0.12.1/src/index.js',
  openMore:async page=>{if(!await page.locator('#fk-more-drawer').isVisible())await page.locator('.fk-more').click();},
  // The way an owner sets it: in fragment-kit.config.json.
  configureProblemReports:async(context,problemReports)=>{
    reporting.add(context);
    await context.route('**/fragment-kit.config.json',route=>route.fulfill({json:{...settings,feedback:{...settings.feedback,problemReports}}}));
  },
  // Editing leaves the address alone here, so a report is tested with a diagram opened from its link.
  edit:async(page,src)=>{
    if(!reporting.has(page.context()))return page.locator('#source').fill(src);
    await page.evaluate(value=>{location.hash='h1='+btoa(JSON.stringify({src:value,pos:{}})).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');},src);
    await page.waitForFunction(value=>document.getElementById('source').value===value,src);
  },
};
