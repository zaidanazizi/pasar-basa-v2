const assert=require('node:assert/strict');
const {chromium} = require(process.env.PASAR_BASA_PLAYWRIGHT || 'playwright');
const fs = require('node:fs');
const out = 'test-results/polish';
fs.mkdirSync(out, {recursive:true});
(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const context=await browser.newContext();
const page=await context.newPage();
const base=process.env.PASAR_BASA_QA_URL || 'http://127.0.0.1:4173';
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const shot=name=>page.screenshot({path:out + '/'+name+'.png'});
const button=name=>page.getByRole('button',{name,exact:true});
const heading=name=>page.getByRole('heading',{name,exact:true});
const open=async(width,height)=>{await page.setViewportSize({width,height});await page.goto(base);await page.evaluate(()=>document.fonts.ready);};
for(const [w,h] of [[1440,900],[1280,720],[390,844]]){
await open(w,h);
await page.waitForFunction(()=>document.querySelector('video')?.currentTime>0);
const video=page.locator('video');
assert.ok(await video.evaluate(v=>v.loop&&v.muted&&v.playsInline));
await button('Jeda animasi Nadia').click();
await button('Putar animasi Nadia').waitFor();
assert.ok(await video.evaluate(v=>v.paused));
await button('Putar animasi Nadia').click();
await button('Jeda animasi Nadia').waitFor();
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),w);
const stop=await button('Jeda animasi Nadia').boundingBox();
assert.ok(stop.y+stop.height<=h);
if(w!==1440)await shot('welcome-'+w+'x'+h);
}
await page.route('**/assets/nadia/welcome.webm',r=>r.abort());
await open(1280,720);
await page.locator('.welcome-art img').waitFor();
assert.equal(await page.locator('video').count(),0);
await button('Mulai belajar').click();
await heading('Titipan saka Ibu.').waitFor();
assert.equal(await heading('Titipan saka Ibu.').evaluate(e=>getComputedStyle(e).outlineStyle),'none');
await page.unroute('**/assets/nadia/welcome.webm');
const key='pasar-basa:checkpoint';
const seed=async(stage,extra={})=>{
await page.evaluate(({key,stage,extra})=>localStorage.setItem(key,JSON.stringify({version:1,stage,completedVocabulary:['cabai','tomat','pisang'],correctVocabulary:stage==='vocabulary-challenge'?0:3,...extra})),{key,stage,extra});
await page.reload();
};
await seed('vocabulary-challenge');
await button('Pisang').click();
await page.getByRole('status').filter({hasText:'Belum tepat.'}).waitFor();
await shot('challenge-incorrect-1280x720');
await button('Cabai').focus(); await page.keyboard.press('Enter');
await page.getByRole('status').filter({hasText:'Tepat!'}).waitFor();
assert.equal(await button('Cabai').getAttribute('data-answer-state'),'correct');
assert.ok(await button('Soal berikutnya').evaluate(e=>e===document.activeElement && e.matches(':focus-visible')));
await shot('challenge-correct-1280x720');
await page.setViewportSize({width:390,height:844});
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
await shot('challenge-correct-390x844');
await page.emulateMedia({reducedMotion:'reduce'});
await page.setViewportSize({width:1440,height:900});
await seed('vr-exploration',{marketScene:'lorong',marketHelpSeen:true});
await heading('Lorong Pasar').waitFor();
await page.locator('.market-guidance button').first().waitFor();
assert.equal(await page.locator('.market-panorama').evaluate(e=>getComputedStyle(e).animationDuration),'0s');
await shot('market-corridor');
assert.deepEqual(errors,[]);
console.log('R11.1 welcome loop flags, pause/resume, failure fallback, keyboard focus, and reduced motion passed');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

