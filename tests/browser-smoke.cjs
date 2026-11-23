/* Browser-only regression: no runtime dependencies are shipped with the site. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const playwright = require('playwright');

const root = path.resolve(process.env.HAI_SITE_ROOT || path.join(__dirname, '../_site'));
const pages = ['index.html', 'talks.html', 'events.html', 'talk.html',
  'handbook.html', 'collaboration.html', 'links.html', 'team.html'];
const mime = {'.html':'text/html', '.js':'application/javascript', '.css':'text/css',
  '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.ico':'image/x-icon',
  '.json':'application/json', '.webmanifest':'application/manifest+json'};
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end('Not found'); return;
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await playwright[process.env.HAI_BROWSER || 'chromium'].launch({headless:true});
    for (const width of [390, 1280]) {
      for (const filename of pages) {
        const page = await browser.newPage({viewport:{width,height:844}});
        await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const route = filename === 'talk.html' ? 'talk.html?id=uniwam' : filename;
        const response = await page.goto(origin + '/' + route, {waitUntil:'load'});
        assert.equal(response.status(), 200, route);
        await page.locator('.site-header .nav-links').waitFor({state:'attached'});
        assert.equal(await page.locator('.site-header').count(), 1, filename);
        assert.equal(await page.locator('.site-footer').count(), 1, filename);
        assert.ok((await page.title()).length > 4, 'Missing document title: ' + filename);
        assert.equal(await page.locator('#langToggle').count(), 1, filename);
        if (width === 1280) {
          for (const height of [600, 844]) {
            await page.setViewportSize({width, height});
            assert.equal(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth), true,
              'English sidebar must fit its width @ ' + height);
            assert.equal(await page.locator('.site-header .brand-name>span .brand-line').evaluate(line => {
              const range = document.createRange();
              range.selectNodeContents(line);
              return range.getClientRects().length;
            }), 1, 'English site name stays on one line');
          }
        }
        await page.locator('#langToggle').click();
        assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', filename);
        assert.equal((await page.locator('.nav-links a').first().textContent()).trim(), '首页', filename);
        if (width === 1280) assert.equal(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth), true,
          'Chinese sidebar must fit its width');
        if (width === 390) {
          await page.locator('#menuToggle').click();
          assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'true', filename);
          await page.locator('#menuToggle').click();
          assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'false', filename);
        }
        if (filename === 'talk.html') {
          assert.match(await page.locator('[data-talk-title]').textContent(), /UniWAM/);
        }
        if (filename === 'team.html') {
          assert.equal(await page.locator('.team-lane').count(), 3);
          assert.equal(await page.locator('.member-card').count(), 65);
          assert.equal(await page.locator('.member-placeholder').count(), 60);
          assert.equal(await page.locator('.milestone-member').count(), 5);
          const lane = page.locator('.team-lane').first();
          await lane.hover();
          await page.waitForFunction(() => [...document.querySelectorAll('.team-lane:first-child .member-card')]
            .some(card => Number(getComputedStyle(card).opacity) > .5));
          const visible = await lane.locator('.member-card').evaluateAll(cards =>
            cards.findIndex(card => Number(getComputedStyle(card).opacity) > .5));
          assert.ok(visible >= 0, 'A member must be visible in the first row');
          await lane.locator('.member-expand').nth(visible).click();
          assert.equal(await page.locator('.member-dialog').evaluate(dialog => dialog.open), true);
          await page.keyboard.press('Escape');
          await page.waitForFunction(() => !document.querySelector('.member-dialog').open);
        }
        if (filename === 'talks.html') {
          assert.ok(await page.locator('[data-talks-list="past"] article').count() >= 2);
          assert.equal(await page.locator('.talk-window iframe').count(), 0,
            'Video iframe must be created only on user request');
          await page.locator('[data-open-talk]').first().click();
          assert.equal(await page.locator('[role="dialog"]').isVisible(), true,
            'Replay dialog opens on explicit request');
          assert.equal(await page.locator('.talk-window iframe').count(), 1,
            'Playback loads only inside open replay dialog');
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('[role="dialog"]').isVisible(), false,
            'Escape closes replay dialog');
          assert.equal(await page.locator('.talk-window iframe').count(), 0,
            'Closing dialog removes the embedded third-party player');
        }
        assert.deepEqual(errors, [], filename + ' @ ' + width + 'px');
        await page.close();
      }
    }
    for (const width of [390, 1280]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
      await page.goto(origin + '/index.html?lang=zh');
      await page.locator('#navLinks').waitFor({state:'attached'});
      await page.evaluate(() => { window.originalHeader = document.querySelector('.site-header'); });
      const navigate = async filename => {
        if (width === 390) await page.locator('#menuToggle').click();
        await page.locator(`#navLinks a[href="${filename}"]`).click();
        await page.waitForFunction(filename => location.pathname.endsWith('/' + filename) && document.querySelector('main') === document.activeElement, filename);
        assert.equal(await page.evaluate(() => window.originalHeader === document.querySelector('.site-header')), true, 'Navigation preserves the shell');
        assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
        assert.equal(await page.locator('#navLinks [aria-current="page"]').getAttribute('href'), filename);
        if (filename === 'talks.html') {
          await page.locator('[data-open-talk]').first().click();
          assert.equal(await page.locator('.talk-window iframe').count(), 1);
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('.talk-window iframe').count(), 0);
        }
      };
      if (width === 390) {
        assert.equal(await page.locator('#navLinks').evaluate(nav => nav.inert), true);
        await page.locator('#menuToggle').click();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'false');
        assert.equal(await page.locator('#menuToggle').evaluate(menu => menu === document.activeElement), true);
        await page.locator('#menuToggle').click();
        await page.locator('main').click({position:{x:10,y:600}});
        assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'false');
      }
      for (const filename of ['team.html', 'talks.html', 'links.html', 'talks.html', 'team.html', 'index.html']) await navigate(filename);
      assert.equal(await page.locator('.member-dialog').count(), 0, 'Member dialog is disposed on leave');
      assert.equal(await page.locator('.talk-window').count(), 0, 'Player is disposed on leave');
      await page.goBack();
      await page.waitForSelector('.member-dialog', {state:'attached'});
      assert.equal(await page.locator('.member-expand').count(), 65, 'History reinitializes members once');
      assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'false');
      await page.goForward();
      await page.waitForSelector('#networkCanvas');
      if (process.env.HAI_SCREENSHOT_DIR) {
        await page.locator('main').evaluate(main => Promise.all(main.getAnimations().map(animation => animation.finished)));
        await page.waitForFunction(() => [...document.querySelectorAll('[data-counter]')].filter(counter => {
          const bounds = counter.getBoundingClientRect();
          return bounds.top >= 0 && bounds.bottom < innerHeight;
        }).every(counter => Number(counter.textContent) === Number(counter.dataset.counter)));
        await page.screenshot({path:path.join(process.env.HAI_SCREENSHOT_DIR, `hai-${width}.png`)});
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.ok(await page.locator('main').evaluate(main => parseFloat(getComputedStyle(main).animationDuration) < .001));
      const question = page.locator('.accordion-item button').first();
      await question.click();
      assert.equal(await question.getAttribute('aria-expanded'), 'true');
      await page.locator('#langToggle').click();
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('.accordion-panel').first().evaluate(panel => panel.inert), false);
      await question.click();
      assert.equal(await page.locator('.accordion-panel').first().evaluate(panel => panel.inert), true);
      assert.deepEqual(errors, [], 'Repeated navigation @ ' + width);
      await page.close();
    }
    const restricted = await browser.newContext();
    await restricted.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() { throw new DOMException('Storage blocked', 'SecurityError'); }
      });
    });
    const blocked = await restricted.newPage();
    const blockedErrors = [];
    blocked.on('pageerror', error => blockedErrors.push(error.message));
    await blocked.goto(origin + '/talks.html?lang=zh', {waitUntil:'load'});
    await blocked.locator('.site-header').waitFor();
    assert.equal(await blocked.locator('html').getAttribute('lang'), 'zh-CN');
    assert.ok(await blocked.locator('[data-talks-list="past"] article').count() >= 2,
      'Talks must render when browser storage is unavailable');
    await blocked.locator('#langToggle').click();
    assert.equal(await blocked.locator('html').getAttribute('lang'), 'en');
    assert.deepEqual(blockedErrors, [], 'Unavailable localStorage must not break page initialization');
    await restricted.close();
    console.log('Browser smoke passed: 8 routes × 2 widths, i18n, navigation, Talks, members and restricted storage');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
