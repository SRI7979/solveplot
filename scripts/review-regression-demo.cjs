/* eslint-disable @typescript-eslint/no-require-imports -- standalone browser review */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.DEMO_ORIGIN || 'http://localhost:3001';
const out = path.resolve('docs/regression-demo-review');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.BROWSER_PATH || '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',headless:true});
  const checks = [];
  try {
    for (const width of [390, 768, 1363]) {
      console.log('Watching hero at', width);
      const page = await browser.newPage({viewport:{width,height:width<700?844:936}});
      let paid = 0, calculators = 0;
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',request=>{if(/\/api\/(solve|tutor)/.test(request.url()))paid++;if(request.url().includes('calculator.js'))calculators++;});
      await page.goto(origin);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2);
      const video = page.locator('video');
      const media = await video.evaluate(v=>({duration:v.duration,loop:v.loop,muted:v.muted,src:v.currentSrc}));
      assert.ok(Math.abs(media.duration-12)<.1);assert.equal(media.loop,true);assert.equal(media.muted,true);
      assert.ok(media.src.includes(width<701?'phone':'desktop'));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      assert.equal(await page.getByRole('heading',{name:'Set up your workspace',exact:true}).count(),0);
      if(width!==768){
        await video.scrollIntoViewIfNeeded();
        await video.evaluate(v=>{v.currentTime=0;return v.play();});
        await page.waitForFunction(()=>document.querySelector('video').currentTime>1.4);
        await page.locator('.product-film').screenshot({path:path.join(out,'drag-'+width+'.png'),caret:'initial'});
        await page.waitForFunction(()=>document.querySelector('video').currentTime>6.35);
        await page.locator('.product-film').screenshot({path:path.join(out,'fit-'+width+'.png'),caret:'initial'});
        await page.waitForFunction(()=>document.querySelector('video').currentTime>9.3);
        await video.evaluate(v=>v.pause());
        await page.locator('.coastal-hero').screenshot({path:path.join(out,'hero-'+width+'.png'),caret:'initial'});
        await video.evaluate(v=>v.play());
        await page.waitForFunction(()=>document.querySelector('video').currentTime<.7);
        await video.evaluate(v=>v.pause());
      }else{
        await video.evaluate(v=>{v.pause();v.currentTime=9.5;});
        await page.waitForTimeout(150);
        await page.locator('.coastal-hero').screenshot({path:path.join(out,'hero-'+width+'.png'),caret:'initial'});
      }
      await page.getByRole('button',{name:'Saved tricks',exact:true}).click();
      await page.getByRole('heading',{name:'Fit a quadratic to a table'}).waitFor();
      await page.locator('.memory-example').screenshot({path:path.join(out,'saved-'+width+'.png'),caret:'initial'});
      await page.getByRole('button',{name:'History',exact:true}).click();
      await page.getByRole('heading',{name:'Find f(10) from three points'}).waitFor();
      await page.getByRole('button',{name:'Explain this step',exact:true}).click();
      await page.getByRole('heading',{name:'Why is the answer 7, not 22?'}).waitFor();
      assert.equal(paid,0);assert.equal(calculators,0);assert.deepEqual(errors,[]);
      checks.push({width,media,paidRequests:paid,calculatorRequests:calculators,errors,features:'History / Saved tricks / Ask AI sample passed',loop:'pass'});
      await page.close();
    }
    const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await reduced.goto(origin);await reduced.waitForTimeout(500);
    assert.equal(await reduced.locator('video').evaluate(v=>v.paused),true);
    await reduced.getByRole('button',{name:'Play demonstration',exact:true}).click();
    await reduced.waitForFunction(()=>document.querySelector('video').currentTime>0);
    await reduced.getByRole('button',{name:'Pause demonstration',exact:true}).click();
    await reduced.getByRole('button',{name:'Show demonstration captions'}).click();
    assert.equal(await reduced.locator('video').evaluate(v=>v.textTracks[0].mode),'showing');
    await reduced.close();
    const nojs=await browser.newPage({viewport:{width:390,height:844},javaScriptEnabled:false});
    await nojs.goto(origin);
    assert.ok((await nojs.locator('.film-poster img').evaluate(el=>el.currentSrc)).includes('regression-phone'));
    assert.ok(await nojs.getByRole('link',{name:'Create an account',exact:true}).first().isVisible());
    await nojs.close();
    const failed=await browser.newPage({viewport:{width:390,height:844}});
    await failed.route('**/demo/regression-phone.webm',r=>r.abort());await failed.goto(origin);
    await failed.getByText('Playback unavailable · explore the example below',{exact:true}).waitFor();
    assert.ok(await failed.locator('.film-poster').isVisible());await failed.close();
    fs.writeFileSync(path.join(out,'browser-checks.json'),JSON.stringify({checks,reducedMotion:'pass',staticFallback:'pass',failedMediaFallback:'pass',liveModelCalls:0},null,2));
    console.log('Continuous sequence, loop, features, reduced motion and fallbacks passed');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
