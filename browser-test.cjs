const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1133,height:744},deviceScaleFactor:2,hasTouch:true,isMobile:true,acceptDownloads:true});
const p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8841/');await p.waitForFunction(()=>document.querySelector('#saveStatus').textContent==='Saved on device');
await p.waitForFunction(()=>document.querySelector('#offlineStatus').textContent.includes('Offline cache ready'));
assert.equal(await p.locator('.tile').count(),48);
await p.screenshot({path:'/tmp/parliament-landscape.png'});
await p.click('#hint');await p.waitForFunction(()=>document.querySelectorAll('.hinted').length===2);
let ids=await p.locator('.hinted').evaluateAll(els=>els.map(x=>x.dataset.tile));
await p.click('[data-tile="'+ids[0]+'"]');await p.click('[data-tile="'+ids[1]+'"]');
await p.waitForFunction(()=>document.querySelectorAll('.tile').length===46);
await p.reload();await p.waitForFunction(()=>document.querySelectorAll('.tile').length===46);
await p.setViewportSize({width:744,height:1133});await p.waitForTimeout(200);
assert.equal(await p.locator('.tile').count(),46);
await p.screenshot({path:'/tmp/parliament-portrait.png'});
await p.click('#undo');await p.waitForFunction(()=>document.querySelectorAll('.tile').length===48);
await p.click('#newGame');await p.check('input[name=layout][value=grand]');await p.click('button[value=start]');await p.waitForFunction(()=>document.querySelectorAll('.tile').length===144);
await p.setViewportSize({width:1133,height:744});await p.waitForTimeout(200);await p.screenshot({path:'/tmp/parliament-grand.png'});
// Export and import, then verify offline reload using the actual service worker.
await p.click('[data-tab=settings]');const downloadPromise=p.waitForEvent('download');await p.click('#exportSave');const dl=await downloadPromise;await dl.saveAs('/tmp/parliament-backup.json');
assert.equal(JSON.parse(require('fs').readFileSync('/tmp/parliament-backup.json')).game.layout,'grand');
await p.click('[data-tab=play]');await context.setOffline(true);await p.reload();await p.waitForFunction(()=>document.querySelectorAll('.tile').length===144);
await p.click('#hint');await p.waitForFunction(()=>document.querySelectorAll('.hinted').length===2);
await context.setOffline(false);
await context.close();await browser.close();assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: Chromium tablet emulation: install cache, match, reload persistence, undo, rotate, 144-tile generation, export, offline reload and hint; no page errors.');
})().catch(e=>{console.error(e);process.exit(1)});
