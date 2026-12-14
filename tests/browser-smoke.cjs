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

const brandLines = {
  en: ['HKUST', 'Frontier AI Community'],
  'zh-Hant': ['香港科技大學', '前沿人工智能社區'],
  'zh-CN': ['香港科技大学', '前沿人工智能社区']
};

async function assertBrand(page, language) {
  assert.ok(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth),
    'Navigation fits with the ' + language + ' brand title');
  const brands = page.locator('.brand-name');
  assert.equal(await brands.count(), 2, 'Header and footer each have a brand title');
  for (const brand of await brands.all()) {
    assert.equal(await brand.getAttribute('lang'), language);
    assert.deepEqual(await brand.locator(':scope > *').allTextContents(), brandLines[language]);
    const link = brand.locator('..');
    assert.equal(await link.getAttribute('href'), 'index.html');
    assert.equal(await link.getAttribute('aria-label'), brandLines[language].join(' '));
    assert.ok(await brand.evaluate(name => {
      const bounds = name.getBoundingClientRect();
      let previousBottom = bounds.top;
      return [...name.querySelectorAll('.brand-line')].every(line => {
        const row = line.getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(line);
        const ink = text.getBoundingClientRect();
        const fits = row.top >= previousBottom - 1 && ink.left >= Math.max(0, bounds.left - 1) &&
          ink.right <= Math.min(document.documentElement.clientWidth, bounds.right + 1) &&
          ink.height <= parseFloat(getComputedStyle(line).lineHeight) + 1;
        previousBottom = row.bottom;
        return fits;
      });
    }), 'Brand text fits two separate lines within the viewport');
  }
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await playwright[process.env.HAI_BROWSER || 'chromium'].launch({headless:true});
    const staticContext = await browser.newContext({javaScriptEnabled:false});
    const staticPage = await staticContext.newPage();
    for (const filename of pages.filter(name => name !== 'talk.html')) {
      await staticPage.goto(origin + '/' + filename);
      assert.ok((await staticPage.locator('main h1').textContent()).trim(), 'Static English heading: ' + filename);
      assert.ok((await staticPage.locator('main').textContent()).trim().length > 100, 'Static readable content: ' + filename);
    }
    await staticContext.close();
    for (const id of [...fs.readFileSync(path.join(root, 'assets/js/talks-data.js'), 'utf8').matchAll(/^\s+id:\s*'([^']+)'/gm)].map(match => match[1])) {
      const page = await browser.newPage();
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
      for (const lang of ['en', 'zh-Hant', 'zh']) {
        await page.goto(origin + '/talk.html?id=' + id + '&lang=' + lang);
        await page.waitForFunction(() => document.querySelector('link[rel="canonical"]'));
        assert.ok((await page.locator('link[rel="canonical"]').getAttribute('href')).endsWith('/talk.html?id=' + id));
        assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), await page.title());
        assert.equal(await page.locator('meta[name="description"]').getAttribute('content'), await page.locator('[data-talk-abstract]').textContent());
      }
      await page.close();
    }
    for (const width of [390, 768, 1280]) {
      for (const filename of pages) {
        const page = await browser.newPage({viewport:{width,height:844}});
        await page.addInitScript(() => {
          window.cspViolations = [];
          document.addEventListener('securitypolicyviolation', event => window.cspViolations.push(event.violatedDirective));
        });
        await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => {
          if (response.url().startsWith(origin) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
        });
        if (filename === 'team.html') await page.addInitScript(() => {
          const raf = window.requestAnimationFrame;
          window.teamFrames = 0;
          window.requestAnimationFrame = callback => raf(time => {
            window.teamFrames++;
            callback(time);
          });
        });
        const route = filename === 'talk.html' ? 'talk.html?id=uniwam' : filename;
        const response = await page.goto(origin + '/' + route, {waitUntil:'load'});
        assert.equal(response.status(), 200, route);
        await page.locator('.site-header .nav-links').waitFor({state:'attached'});
        assert.equal(await page.locator('.site-header').count(), 1, filename);
        assert.equal(await page.locator('.site-footer').count(), 1, filename);
        assert.equal(await page.locator('html').getAttribute('lang'), 'en', 'New visitors start in English');
        assert.ok((await page.title()).length > 4, 'Missing document title: ' + filename);
        const hero = page.locator('.hero, .page-hero').first();
        if (await hero.count()) assert.match(await hero.evaluate(element => getComputedStyle(element, '::before').backgroundImage),
          /\/images\/backgrounds\/two-campuses\.jpg/, 'Hero uses the shared campus background');
        assert.equal(await page.locator('#langToggle').count(), 1, filename);
        assert.equal(await page.locator('#navLinks a[href="team.html"]').textContent(), 'Community');
        assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), await page.title());
        assert.equal(await page.locator('meta[name="description"]').getAttribute('content'),
          await page.locator('meta[name="twitter:description"]').getAttribute('content'));
        if (filename !== 'talk.html') assert.equal(await page.locator('link[rel="canonical"]').count(), 1);
        const spacing = await page.evaluate(() => {
          const space = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--section-space'));
          const first = document.querySelector('main .kicker, main .eyebrow, main h1');
          return {
            space,
            firstTop: first.getBoundingClientRect().top,
            headerBottom: document.querySelector('.site-header').getBoundingClientRect().bottom,
            sections: [...document.querySelectorAll('main > .section, main > .section-tight, main > .team-section')]
              .map(section => parseFloat(getComputedStyle(section).paddingBottom)),
          };
        });
        assert.ok(spacing.firstTop >= (width <= 1050 ? spacing.headerBottom : 0) + spacing.space - 1,
          'Page introduction clears navigation with consistent spacing: ' + filename);
        assert.ok(spacing.sections.every(space => space === spacing.space), 'Sections share the spacing scale: ' + filename);
        if (width === 1280) {
          for (const height of [600, 844]) {
            await page.setViewportSize({width, height});
            assert.equal(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth), true,
              'English sidebar must fit its width @ ' + height);
          }
        }
        await assertBrand(page, 'en');
        await page.locator('#langToggle').click();
        assert.equal(await page.locator('html').getAttribute('lang'), 'zh-Hant', filename);
        assert.equal((await page.locator('.nav-links a').first().textContent()).trim(), '首頁', filename);
        assert.equal(await page.locator('#navLinks a[href="team.html"]').textContent(), '共建與聯繫');
        await assertBrand(page, 'zh-Hant');
        if (width === 1280) assert.equal(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth), true,
          'Traditional Chinese sidebar must fit its width');
        await page.locator('#langToggle').click();
        assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN', filename);
        assert.equal((await page.locator('.nav-links a').first().textContent()).trim(), '首页', filename);
        assert.equal(await page.locator('#navLinks a[href="team.html"]').textContent(), '共建与联系');
        await assertBrand(page, 'zh-CN');
        if (width === 1280) assert.equal(await page.locator('.site-header .nav-wrap').evaluate(nav => nav.scrollWidth <= nav.clientWidth), true,
          'Chinese sidebar must fit its width');
        if (width <= 1050) {
          await page.locator('#menuToggle').click();
          assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'true', filename);
          await page.locator('#menuToggle').click();
          assert.equal(await page.locator('#menuToggle').getAttribute('aria-expanded'), 'false', filename);
        }
        if (filename === 'index.html') {
          assert.equal(await page.locator('#benefits .benefit-card').count(), 5);
          assert.equal(await page.locator('#portals .project-card').count(), 4);
          assert.equal(await page.locator('#ecosystem .program-card').count(), 4);
          assert.match(await page.locator('#portals a[data-feiyue-link]').first().getAttribute('href'), /\?lang=zh-CN$/);
        }
        if (filename === 'collaboration.html') {
          assert.equal(await page.locator('#showcase-mechanism .feature-card').count(), 2);
          assert.equal(await page.locator('#project-board .project-card').count(), 3);
        }
        if (filename === 'events.html') {
          assert.equal(await page.locator('#event-formats .feature-card').count(), 4);
          assert.equal(await page.locator('#upcoming .upcoming-archive-bar').count(), 1);
        }
        if (filename === 'talk.html') {
          assert.match(await page.locator('[data-talk-title]').textContent(), /UniWAM/);
        }
        if (filename === 'team.html') {
          assert.equal(await page.locator('.team-recruit .benefit-card').count(), 5);
          assert.equal(await page.locator('.recruit-perks .recruit-perk').count(), 4);
          assert.equal(await page.locator('.member-card').count(), 7);
          assert.equal(await page.locator('#team-rail .member-card').count(), 6);
          assert.equal(await page.locator('#team-rail .member-copy h3').nth(1).textContent(), '\u5085\u8c22\u61ff (Shine)', 'Shine follows hanqing');
          assert.equal(await page.locator('section[aria-labelledby="community-members-title"] .member-card').count(), 1);
          assert.equal(await page.locator('.member-placeholder, .member-expand, .member-dialog').count(), 0);
          assert.equal(await page.locator('.member-grid').evaluateAll(grids => grids.every(grid => grid.scrollWidth <= grid.clientWidth)), true);
          const recruitBounds = await page.locator('.team-recruit .container').boundingBox();
          for (const grid of await page.locator('.member-grid').all()) {
            const bounds = await grid.boundingBox();
            assert.equal(bounds.x, recruitBounds.x, 'Member grids start at the shared content edge');
            assert.equal(bounds.width, recruitBounds.width, 'Member grids use the shared content width');
          }
          assert.equal(await page.locator('[data-i18n="teamMphil"]').count(), 5);
          assert.equal(await page.locator('[data-i18n="teamPhd"]').count(), 1);
          assert.equal(await page.locator('.member-grid a[href]').count(), 4);
          assert.equal(await page.locator('.member-grid a[href="https://www.futseyi.com/"] svg').count(), 1);
          assert.equal(await page.locator('.member-card:not(:has(a))').count(), 3);
          for (const language of ['en', 'zh-Hant', 'zh-CN']) {
            while (await page.locator('html').getAttribute('lang') !== language) await page.locator('#langToggle').click();
            assert.equal(await page.locator('.member-copy h3, .member-degree').evaluateAll(items => items.every(item => item.scrollWidth <= item.clientWidth)), true,
              'Member names and identities fit without horizontal clipping');
            assert.equal(await page.locator('.member-degree').evaluateAll(items => items.every(item => item.scrollHeight <= item.clientHeight)), true);
          }
          const frames = await page.evaluate(() => window.teamFrames);
          await page.waitForTimeout(150);
          assert.equal(await page.evaluate(() => window.teamFrames), frames, 'Static members do not schedule animation frames');
          const homepageLink = page.locator('.member-grid a').first();
          const url = await homepageLink.evaluate(link => link.href);
          await page.context().route(url, route => route.fulfill({contentType:'text/html', body:'<title>Member homepage</title>'}));
          await homepageLink.focus();
          const [homepage] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')]);
          await homepage.waitForLoadState();
          assert.equal(homepage.url(), url, 'Member link opens their personal homepage');
          await homepage.close();
          await page.locator('.member-card:not(:has(a))').first().click();
          assert.equal(await page.locator('dialog').count(), 0, 'Members without a homepage are plain content');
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
        assert.deepEqual(await page.evaluate(() => window.cspViolations), [], 'CSP remains enforced: ' + filename);
        if (filename === 'index.html') {
          await page.locator('#langToggle').click();
          await assertBrand(page, 'en');
          for (const language of Object.keys(brandLines)) {
            await page.goto(origin + '/index.html?lang=' + language);
            assert.equal(await page.locator('html').getAttribute('lang'), language);
            await assertBrand(page, language);
          }
        }
        assert.deepEqual(errors, [], filename + ' @ ' + width + 'px');
        await page.close();
      }
    }
    for (const width of [390, 768, 1280]) {
      const page = await browser.newPage({viewport:{width,height:844}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => route.abort());
      await page.goto(origin + '/index.html?lang=zh');
      await page.locator('#navLinks').waitFor({state:'attached'});
      await page.evaluate(() => { window.originalHeader = document.querySelector('.site-header'); });
      const navigate = async filename => {
        if (width <= 1050) await page.locator('#menuToggle').click();
        await page.locator(`#navLinks a[href="${filename}"]`).click();
        await page.waitForFunction(filename => location.pathname.endsWith('/' + filename) && document.querySelector('main') === document.activeElement, filename);
        assert.equal(await page.evaluate(() => window.originalHeader === document.querySelector('.site-header')), true, 'Navigation preserves the shell');
        assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), await page.title());
        assert.ok((await page.locator('link[rel="canonical"]').getAttribute('href')).endsWith('/' + (filename === 'index.html' ? '' : filename)),
          'Navigation updates the canonical route');
        assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
        assert.equal(await page.locator('#navLinks [aria-current="page"]').getAttribute('href'), filename);
        if (filename === 'talks.html') {
          await page.locator('[data-open-talk]').first().click();
          assert.equal(await page.locator('.talk-window iframe').count(), 1);
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('.talk-window iframe').count(), 0);
        }
      };
      if (width <= 1050) {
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
      await page.waitForSelector('.member-grid');
      assert.equal(await page.locator('.member-card').count(), 7, 'History restores the static member list');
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
    console.log('Browser smoke passed: 8 routes × 3 widths, i18n, navigation, Talks, members and restricted storage');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
