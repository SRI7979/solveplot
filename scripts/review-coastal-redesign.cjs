/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS browser review */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const origin = process.env.DEMO_ORIGIN || 'http://localhost:3001';
const out = path.resolve('docs/coastal-redesign-review');
const fixture = JSON.parse(fs.readFileSync('/tmp/desmo-redesign-fixture.json', 'utf8'));
fs.mkdirSync(out, { recursive: true });
const ndjson = events => events.map(event => JSON.stringify(event)).join('\n') + '\n';
const checks = [];
(async () => {
  const browser = await chromium.launch({ executablePath: '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', headless: true });
  const errors = [];
  function trackErrors(page) {
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error' && /hydration|hasn't mounted|Minified React/i.test(message.text())) errors.push(message.text().slice(0, 500)); });
  }
  try {
    for (const width of process.env.REVIEW_SECTION === 'solver' ? [] : [360, 390, 430, 768, 1280, 1363]) {
      console.log('Review landing', width);
      const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 936 } });
      trackErrors(page);
      let paid = 0, calculators = 0;
      page.on('request', r => { if (/\/api\/(solve|tutor)/.test(r.url())) paid++; if (r.url().includes('calculator.js')) calculators++; });
      await page.goto(origin);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
      await page.evaluate(() => { const v = document.querySelector('video'); v.pause(); v.currentTime = 9.6; });
      await page.waitForTimeout(200);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'landing overflow ' + width);
      assert.match(await page.getByRole('link', { name: 'Create an account', exact: true }).first().getAttribute('href'), /mode=signup/);
      assert.equal(paid, 0); assert.equal(calculators, 0, 'no live calculator loaded by the hero');
      const media = await page.locator('video').evaluate(v => ({ source: v.currentSrc, duration: v.duration }));
      assert.ok(media.source.includes(width <= 700 ? 'phone' : 'desktop'));
      assert.ok(Math.abs(media.duration - 12) < .2);
      if ([390, 768, 1363].includes(width)) {
        await page.screenshot({caret:'initial', path: path.join(out, 'landing-' + width + '.png'), fullPage: true });
        await page.screenshot({caret:'initial', path: path.join(out, 'hero-' + width + '.png') });
      }
      await page.getByRole('button', { name: 'Explain this step', exact: true }).click();
      await page.getByRole('heading', { name: 'Why is the answer 7, not 22?' }).waitFor();
      await page.getByRole('button', { name: 'Use algebra', exact: true }).click();
      assert.ok(await page.getByRole('heading', { name: 'Set the two expressions equal' }).isVisible());
      await page.getByRole('button', { name: 'Graph the equations', exact: true }).click();
      await page.getByText('What can I upload?', { exact: true }).click();
      await page.getByRole('link', { name: 'Create an account', exact: true }).first().click();
      await page.getByRole('heading', { name: 'Create your account' }).waitFor();
      assert.ok(await page.getByRole('button', { name: /Google/ }).isVisible());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'signup overflow ' + width);
      if ([390, 1363].includes(width)) await page.screenshot({caret:'initial', path: path.join(out, 'signup-' + width + '.png') });
      checks.push({ viewport: width, landing: 'pass', signup: 'pass', initialCalculatorRequests: calculators, paidRequests: paid });
      await page.close();
    }
    const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await reduced.goto(origin); await reduced.waitForTimeout(800);
    assert.equal(await reduced.locator('video').evaluate(v => v.paused), true);
    assert.equal(await reduced.locator('html').evaluate(el => getComputedStyle(el).scrollBehavior), 'auto');
    await reduced.getByRole('button', {name:'Play demonstration', exact:true}).click();
    await reduced.waitForFunction(() => document.querySelector('video').currentTime > 0);
    await reduced.getByRole('button', {name:'Pause demonstration', exact:true}).click();
    assert.equal(await reduced.locator('video').evaluate(v => v.paused), true);
    await reduced.getByRole('button', {name:'Show demonstration captions'}).click();
    assert.equal(await reduced.locator('video').evaluate(v => v.textTracks[0].mode), 'showing');
    await reduced.getByRole('button', {name:'Replay demonstration'}).click();
    await reduced.waitForFunction(() => !document.querySelector('video').paused);
    assert.ok(await reduced.locator('video').evaluate(v => v.currentTime < 2));
    await reduced.locator('#questions').scrollIntoViewIfNeeded();
    await reduced.waitForFunction(() => document.querySelector('video').paused);
    await reduced.close();
    const nojs = await browser.newPage({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
    await nojs.goto(origin);
    assert.ok((await nojs.locator('.film-poster img').evaluate(el => el.currentSrc)).includes('phone'));
    assert.ok(await nojs.getByRole('link', { name: 'Create an account', exact: true }).first().isVisible());
    await nojs.close();

    for (const width of process.env.REVIEW_WIDTH ? [Number(process.env.REVIEW_WIDTH)] : [390, 768, 836, 1363]) {
      console.log('Review solver', width);
      const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 936 } });
      trackErrors(page);
      await page.route('**/calculator.js?*', async route => {
        const response = await route.fetch();
        await route.fulfill({ response, body: (await response.text()) + ';{const original=Desmos.GraphingCalculator;Desmos.GraphingCalculator=(...args)=>{const instance=original(...args);if(!args[0].hasAttribute("data-desmo-preflight"))window.reviewCalculator=instance;return instance;}}' });
      });
      await page.route('**/api/solve**', async route => {
        const suffix = new URL(route.request().url()).pathname;
        if (suffix.endsWith('/preflight')) return route.fulfill({ json: { status: 'ready', payload: fixture.payload } });
        if (suffix.endsWith('/method')) return route.fulfill({ contentType: 'application/x-ndjson', body: ndjson([{ type: 'solution', methodId: 'factoring', solution: fixture.algebra }]) });
        return route.fulfill({ contentType: 'application/x-ndjson', body: ndjson([{ type: 'methods', ...fixture.payload }, { type: 'solution', methodId: fixture.payload.selectedMethodId, solution: fixture.solution }, { type: 'done' }]) });
      });
      let tutorCalls = 0;
      await page.route('**/api/tutor', async route => {
        tutorCalls++;
        if (tutorCalls === 1) return route.fulfill({ status: 503, json: { error: 'The tutor is temporarily unavailable. Try again.' } });
        return route.fulfill({ json: { title: 'Reading the intersection', meaning: 'An intersection belongs to both graphs.', whyHere: 'The positive intersection is (7, 22). Its x-coordinate is 7.', example: null, practice: null } });
      });
      await page.route('**/api/tricks', route => route.fulfill({ json: { trick: { id: 'fixture' } } }));
      await page.goto(origin + '/ui-review');
      await page.waitForFunction(() => window.reviewCalculator);
      await page.locator('input[type=file]').setInputFiles('public/sample-question.png');
      await page.getByRole('button', { name: 'Solve', exact: true }).click();
      await page.getByTestId('explanation-line').first().waitFor();
      await page.getByRole('button', { name: 'Save this trick', exact: true }).click();
      await page.getByRole('button', { name: 'Saved', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Saved', exact: true }).click();
      await page.getByRole('button', { name: 'Save this trick', exact: true }).waitFor();
      await page.getByRole('button', { name: 'Explain this step', exact: true }).first().click();
      await page.getByRole('textbox', { name: 'Add a question (optional)' }).fill('Why do these graphs answer the question?');
      await page.getByRole('button', { name: 'Ask AI Tutor', exact: true }).click();
      await page.getByRole('button', { name: 'Try again', exact: true }).click();
      await page.getByRole('heading', { name: 'Reading the intersection' }).waitFor();
      await page.getByRole('button', { name: 'Close the tutor' }).click();
      assert.equal(tutorCalls, 2, 'retry used the same context');
      if (width === 1363) {
        await page.getByTestId('structure').locator('p').first().evaluate(el => { const range=document.createRange();range.selectNodeContents(el);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);document.dispatchEvent(new Event('selectionchange')); });
        await page.getByTestId('ask-ai-tutor-selection').click();
        await page.getByTestId('tutor-panel').waitFor();
        await page.getByRole('button', { name: 'Close the tutor' }).click();
      }
      const original = await page.evaluate(() => { const calc=window.reviewCalculator;calc.setExpressions([{ id:'student', latex:'y=4' }]);calc.setMathBounds({left:-2,right:10,bottom:-5,top:35});return { rows:calc.getExpressions(), bounds:calc.graphpaperBounds.mathCoordinates }; });
      await page.getByLabel('Solving method', { exact: true }).selectOption('factoring');
      await page.getByText(/then factor their difference/).waitFor();
      if (width >= 820) assert.equal(await page.locator('#calculator-panel').isVisible(), false);
      await page.getByLabel('Solving method', { exact: true }).selectOption(fixture.payload.selectedMethodId);
      const restored = await page.evaluate(() => ({ rows:window.reviewCalculator.getExpressions(), bounds:window.reviewCalculator.graphpaperBounds.mathCoordinates }));
      assert.deepEqual(restored, original, 'graph edits and bounds survive switching to algebra and back');
      for (const mode of ['light', 'dark']) {
        await page.getByRole('button', { name: 'Appearance settings', exact: true }).click();
        const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true });
        await dialog.getByRole('button', { name: mode === 'light' ? 'Light' : 'Dark', exact: true }).click();
        await page.screenshot({caret:'initial', path:path.join(out, 'appearance-' + width + '-' + mode + '.png') });
        await dialog.getByRole('button', { name: 'Done', exact: true }).click();
        await page.evaluate(() => window.scrollTo(0, 0));
        if (width < 820) await page.getByRole('tab', { name: 'Explanation', exact: true }).click();
        await page.screenshot({caret:'initial', path:path.join(out, 'solver-' + width + '-' + mode + '.png') });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'solver overflow ' + width);
        if (width < 820) {
          await page.getByRole('tab', { name: 'Calculator', exact: true }).click();
          await page.screenshot({caret:'initial', path:path.join(out, 'calculator-' + width + '-' + mode + '.png') });
          await page.getByRole('tab', { name: 'Explanation', exact: true }).click();
        }
      }
      await page.goto(origin + '/ui-review?screen=settings');
      await page.getByRole('heading', { name:'Settings', exact:true }).waitFor();
      await page.screenshot({caret:'initial',path:path.join(out,'settings-'+width+'.png')});
      await page.goto(origin + '/ui-review?screen=tricks');
      await page.getByRole('list', { name: 'Saved calculator steps' }).waitFor();
      await page.screenshot({caret:'initial',path:path.join(out,'tricks-'+width+'.png')});
      await page.getByRole('button', {name:'Remove saved trick Graph both equations'}).click();
      await page.getByRole('heading', {name:'No saved tricks yet'}).waitFor();
      await page.goto(origin + '/ui-review?screen=history');
      await page.getByRole('heading', {name:'Your problems'}).waitFor();
      assert.equal(await page.locator('main h2').count(), 2);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'history overflow ' + width);
      await page.screenshot({caret:'initial',path:path.join(out,'history-'+width+'.png')});
      checks.push({viewport:width, solver:'pass', tutor:width === 1363 ? 'selection/step/error/retry passed with fixtures' : 'step/error/retry passed with fixtures', saveRemove:'pass', history:'pass', themes:'pass', graphState:'preserved'});
      await page.close();
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify({checks, errors, liveModelCalls:0, note:'Browser API fixtures for solve/tutor/tricks; real Desmos API; fictional account; live backend contracts covered by unit tests.'},null,2));
    console.log(JSON.stringify(checks, null, 2));
  } catch (error) { const pages = browser.contexts().flatMap(context => context.pages()); if (pages.length) await pages.at(-1).screenshot({caret:'initial',path:path.join(out,'review-failure.png')}).catch(() => {}); throw error; } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
