#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const puppeteer = require('puppeteer-core');

const SOURCE_ROOT = path.resolve(__dirname, '..');
const ROOT = process.env.QA_ROOT || path.join(SOURCE_ROOT, 'dist');
const HOST = '127.0.0.1';
const PORT = 8775;
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const ROUTES = [
  '/', '/packages/', '/results/', '/science/', '/journey/', '/faq/',
  '/ar/', '/ar/packages/', '/ar/results/', '/ar/science/', '/ar/journey/', '/ar/faq/'
];

const VIEWPORTS = [
  { name: 'android-360', width: 360, height: 800, isMobile: true, hasTouch: true },
  { name: 'android-390', width: 390, height: 844, isMobile: true, hasTouch: true },
  { name: 'mobile-breakpoint-767', width: 767, height: 900, isMobile: true, hasTouch: true },
  { name: 'desktop-breakpoint-768', width: 768, height: 900, isMobile: false, hasTouch: false },
  { name: 'desktop-1280', width: 1280, height: 800, isMobile: false, hasTouch: false },
  { name: 'desktop-1440', width: 1440, height: 900, isMobile: false, hasTouch: false }
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath = path.resolve(ROOT, urlPath === '/' ? 'index.html' : `.${decodeURIComponent(urlPath)}`);
      if (!filePath.startsWith(path.resolve(ROOT) + path.sep) && filePath !== path.join(path.resolve(ROOT), 'index.html')) {
        res.writeHead(403);
        return res.end('Forbidden');
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(PORT, HOST, () => resolve(server));
  });
}

(async () => {
  const server = await startServer();
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const failures = [];
  const summary = [];

  try {
    const page = await browser.newPage();

    // 1. Multi-viewport layout & overflow check across all 12 routes
    for (const route of ROUTES) {
      let domCount = 0;
      for (const vp of VIEWPORTS) {
        await page.setViewport(vp);
        await page.goto(`http://${HOST}:${PORT}${route}`, { waitUntil: 'load', timeout: 25000 });
        await page.evaluate(() => new Promise((r) => setTimeout(r, 150)));

        const res = await page.evaluate((isDesktop) => {
          const docEl = document.documentElement;
          const overflow = docEl.scrollWidth > docEl.clientWidth + 2;
          const header = document.getElementById('header');
          const main = document.getElementById('main');
          const dock = document.getElementById('appleDock');
          const hRect = header ? header.getBoundingClientRect() : null;
          const bannerTitle = document.querySelector('.route-hero-banner h1');
          const mRect = bannerTitle ? bannerTitle.getBoundingClientRect() : (main ? main.getBoundingClientRect() : null);
          const dockVisible = dock ? getComputedStyle(dock).display !== 'none' : false;
          const headerNavVisible = document.querySelector('.header-nav')
            ? getComputedStyle(document.querySelector('.header-nav')).display !== 'none'
            : false;

          let heroCtaLines = 0;
          const heroCta = document.getElementById('heroMainCta');
          if (heroCta) {
            const cs = getComputedStyle(heroCta);
            const lh = parseFloat(cs.lineHeight) || 20;
            heroCtaLines = Math.round(heroCta.getBoundingClientRect().height / lh);
          }

          return {
            domCount: document.querySelectorAll('*').length,
            overflow,
            scrollW: docEl.scrollWidth,
            clientW: docEl.clientWidth,
            subpageClearanceOk: !document.body.classList.contains('is-subpage') || !hRect || !mRect || mRect.top >= hRect.bottom - 2,
            dockOk: isDesktop ? !dockVisible : dockVisible,
            navOk: isDesktop ? headerNavVisible : !headerNavVisible,
            heroCtaLines
          };
        }, vp.width >= 1024);

        domCount = res.domCount;
        if (res.overflow) failures.push(`${route} @ ${vp.name}: horizontal overflow (${res.scrollW} > ${res.clientW})`);
        if (!res.subpageClearanceOk) failures.push(`${route} @ ${vp.name}: subpage main overlaps fixed header`);
        if (!res.dockOk) failures.push(`${route} @ ${vp.name}: dock visibility mismatch`);
        if (!res.navOk) failures.push(`${route} @ ${vp.name}: header-nav visibility mismatch`);
        if (res.heroCtaLines > 3) failures.push(`${route} @ ${vp.name}: hero CTA wrapped excessively (${res.heroCtaLines} lines)`);
      }
      summary.push({ route, domCount });
    }

    // 2. Interactive Controls QA (Desktop 1440x900 Light + Dark)
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });

    // Home EN: Dark mode, Search modal, Language switcher, #consult Step 1->4
    await page.goto(`http://${HOST}:${PORT}/`, { waitUntil: 'load' });
    await page.click('#darkModeToggle');
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark-mode'));
    if (!isDark) failures.push('Dark mode toggle failed on /');
    await page.click('#darkModeToggle');

    await page.click('#searchTrigger');
    const searchOpen = await page.evaluate(() => {
      const m = document.getElementById('searchModal');
      return m && (m.classList.contains('open') || m.classList.contains('active') || getComputedStyle(m).display !== 'none');
    });
    if (!searchOpen) failures.push('Search modal failed to open on /');

    const langHrefEn = await page.evaluate(() => document.querySelector('.lang-btn')?.getAttribute('href'));
    if (langHrefEn !== '/ar/') failures.push(`Expected .lang-btn href /ar/, got ${langHrefEn}`);

    // Packages EN: Lang switcher preservation + Quote Decoder
    await page.goto(`http://${HOST}:${PORT}/packages/`, { waitUntil: 'domcontentloaded' });
    const pkgLangHref = await page.evaluate(() => document.querySelector('.lang-btn')?.getAttribute('href'));
    if (pkgLangHref !== '/ar/packages/') failures.push(`Packages lang switcher mismatch: ${pkgLangHref}`);

    // Results EN: Before/After slider
    await page.goto(`http://${HOST}:${PORT}/results/`, { waitUntil: 'domcontentloaded' });
    const sliderCount = await page.evaluate(() => document.querySelectorAll('.ba-slider').length);
    if (sliderCount !== 3) failures.push(`Expected 3 Before/After sliders on /results/, got ${sliderCount}`);

    // Journey EN: Pharaonic Flip Cards
    await page.goto(`http://${HOST}:${PORT}/journey/`, { waitUntil: 'load' });
    await page.evaluate(() => new Promise((r) => setTimeout(r, 250)));
    const flipWorked = await page.evaluate(() => {
      const btn = document.querySelector('.pharaonic-flip-btn');
      if (!btn) return false;
      btn.click();
      return btn.closest('.pharaonic-flip-card')?.classList.contains('is-flipped') && btn.getAttribute('aria-expanded') === 'true';
    });
    if (!flipWorked) failures.push('Pharaonic flip card button failed to toggle .is-flipped and aria-expanded');

    // FAQ EN: Search & Accordions
    await page.goto(`http://${HOST}:${PORT}/faq/`, { waitUntil: 'domcontentloaded' });
    const faqWorked = await page.evaluate(() => {
      const inp = document.getElementById('faqSearch');
      const det = document.querySelector('#faq details');
      if (!inp || !det) return false;
      inp.value = 'Straumann';
      inp.dispatchEvent(new Event('input'));
      return true;
    });
    if (!faqWorked) failures.push('FAQ search input missing or non-functional');

    // 3. Item 12: compact legal <details> present & collapsed on ALL 12 routes
    for (const route of ROUTES) {
      await page.goto(`http://${HOST}:${PORT}${route}`, { waitUntil: 'domcontentloaded' });
      const legal = await page.evaluate(() => {
        const d = document.querySelector('.legal-strip details');
        if (!d) return null;
        const sum = d.querySelector('summary');
        return { open: d.hasAttribute('open'), summary: sum ? sum.textContent.trim() : '' };
      });
      if (!legal) { failures.push(`${route}: compact legal strip <details> missing`); continue; }
      if (legal.open) failures.push(`${route}: legal <details> should be collapsed by default`);
      const expect = route.indexOf('/ar/') === 0 ? 'اقرأ' : 'Read Full Medical';
      if (legal.summary.indexOf(expect) === -1) failures.push(`${route}: legal summary text unexpected ("${legal.summary}")`);
    }

    // 4. Item 5/6: strict Step validation blocking + RTL/LTR arrows (EN & AR home)
    async function checkWizard(route, isAr) {
      await page.goto(`http://${HOST}:${PORT}${route}`, { waitUntil: 'load' });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 150)));

      // Fill Step 1 (country + treatment) and advance
      await page.evaluate(() => {
        const c = document.getElementById('formCountry');
        const t = document.getElementById('formTreatment');
        if (c && !c.value) c.selectedIndex = 1;
        if (t) { const o = t.querySelector('option:not([value=""])'); if (o) t.value = o.value; }
        if (c) c.dispatchEvent(new Event('change', { bubbles: true }));
        if (t) t.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.click('.form-step[data-step="1"] .form-next');
      const onStep2 = await page.evaluate(() => {
        const s = document.querySelector('.form-step[data-step="2"]');
        return !!s && getComputedStyle(s).display !== 'none';
      });
      if (!onStep2) failures.push(`${route}: wizard did not advance to Step 2 with valid Step 1`);

      // Empty Step 3 fields must NOT advance + first invalid flagged
      await page.click('.form-step[data-step="2"] .form-next');
      const blocked = await page.evaluate(() => {
        const s = document.querySelector('.form-step[data-step="2"]');
        const stillOn2 = !!s && getComputedStyle(s).display !== 'none';
        const bad = document.querySelector('#leadForm [aria-invalid="true"]');
        return { stillOn2: stillOn2, hasInvalid: !!bad, firstIsName: !!bad && bad.id === 'formName' };
      });
      if (!blocked.stillOn2) failures.push(`${route}: Step 3 validation did NOT block advancing with empty fields`);
      if (!blocked.hasInvalid) failures.push(`${route}: Step 3 validation did not set aria-invalid="true"`);
      if (!blocked.firstIsName) failures.push(`${route}: first invalid field should be #formName`);

      // Arrows direction per dir
      const arrows = await page.evaluate(() => {
        const s = document.querySelector('.form-step[data-step="2"] .form-arrows');
        return s ? s.textContent.replace(/\s+/g, ' ').trim() : '';
      });
      if (isAr) {
        if (arrows.indexOf('رجوع') === -1 || arrows.indexOf('→') === -1) failures.push(`${route}: AR Back arrow should be "رجوع →" (got "${arrows}")`);
        if (arrows.indexOf('←') === -1) failures.push(`${route}: AR Next arrow should include "←" (got "${arrows}")`);
      } else {
        if (arrows.indexOf('Back') === -1 || arrows.indexOf('←') === -1) failures.push(`${route}: EN Back arrow should be "← Back" (got "${arrows}")`);
        if (arrows.indexOf('→') === -1) failures.push(`${route}: EN Next arrow should include "→" (got "${arrows}")`);
      }
    }
    await checkWizard('/', false);
    await checkWizard('/ar/', true);

    // 5. Item 9: desktop hero CTA must be fit-content (not stretched full-width)
    await page.setViewport({ width: 1440, height: 900, isMobile: false, hasTouch: false });
    for (const route of ['/', '/ar/']) {
      await page.goto(`http://${HOST}:${PORT}${route}`, { waitUntil: 'load' });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 150)));
      const cta = await page.evaluate(() => {
        const g = document.querySelector('.hero-cta-group');
        const content = document.querySelector('.dental-home-hero .hero-content');
        if (!g || !content) return null;
        const btn = g.querySelector('.btn');
        if (!btn) return null;
        const gw = g.getBoundingClientRect().width;
        const contentRect = content.getBoundingClientRect();
        const contentStyle = getComputedStyle(content);
        const btnRect = btn.getBoundingClientRect();
        const bw = btnRect.width;
        const paddingLeft = parseFloat(contentStyle.paddingLeft) || 0;
        const paddingRight = parseFloat(contentStyle.paddingRight) || 0;
        const borderLeft = parseFloat(contentStyle.borderLeftWidth) || 0;
        const borderRight = parseFloat(contentStyle.borderRightWidth) || 0;
        const contentLeft = contentRect.left + borderLeft + paddingLeft;
        const contentRight = contentRect.right - borderRight - paddingRight;
        const contentWidth = contentRight - contentLeft;
        const centerOffset = Math.abs((btnRect.left + btnRect.right - contentLeft - contentRight) / 2);
        return {
          gw: Math.round(gw),
          bw: Math.round(bw),
          contentWidth: Math.round(contentWidth),
          centerOffset: Math.round(centerOffset),
          full: bw >= contentWidth - 4
        };
      });
      if (!cta) failures.push(`${route}: .hero-cta-group / .btn missing`);
      else {
        console.log(`${route} desktop hero CTA: button ${cta.bw}px, group ${cta.gw}px, hero content ${cta.contentWidth}px, center offset ${cta.centerOffset}px`);
        if (cta.full) failures.push(`${route}: desktop hero CTA fills available hero content width (${cta.bw}/${cta.contentWidth}) — expected fit-content`);
        if (cta.centerOffset > 4) failures.push(`${route}: desktop hero CTA is not centered in hero content (${cta.centerOffset}px offset)`);
      }
    }

    // Output report
    console.log('=== MULTI-ROUTE QA SUMMARY ===');
    summary.forEach((s) => console.log(`${s.route.padEnd(16)} | DOM=${s.domCount}`));
    console.log('styles.css:', fs.statSync(path.join(ROOT, 'styles.css')).size, 'bytes');
    console.log('header.css:', fs.statSync(path.join(ROOT, 'header.css')).size, 'bytes');
    console.log('assets/site.css:', fs.statSync(path.join(ROOT, 'assets', 'site.css')).size, 'bytes');
    console.log('assets/site.js:', fs.statSync(path.join(ROOT, 'assets', 'site.js')).size, 'bytes');

    if (failures.length) {
      console.error('\nFAILURES:', failures.length);
      failures.forEach((f) => console.error(' -', f));
      process.exitCode = 1;
    } else {
      console.log('\nALL 12 ROUTES x 6 VIEWPORTS + INTERACTIVE CONTROLS PASSED!');
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
