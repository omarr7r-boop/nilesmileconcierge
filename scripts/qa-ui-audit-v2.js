const fs = require('fs');
const http = require('http');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.resolve(__dirname, '..');
const HOST = '127.0.0.1';
const PORT = 8777;
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROUTES = ['/', '/packages/', '/results/', '/science/', '/journey/', '/faq/'];
const VIEWPORTS = [
  { label: '390x844', width: 390, height: 844 },
  { label: '360x800', width: 360, height: 800 }
];
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        let pathname = decodeURIComponent(new URL(req.url, `http://${HOST}:${PORT}`).pathname);
        if (pathname.endsWith('/')) pathname += 'index.html';
        const filePath = path.resolve(ROOT, '.' + pathname);
        if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
          res.writeHead(403).end('Forbidden');
          return;
        }
        fs.stat(filePath, (error, stat) => {
          if (error || !stat.isFile()) {
            res.writeHead(404).end('Not found');
            return;
          }
          res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
          fs.createReadStream(filePath).pipe(res);
        });
      } catch (error) {
        res.writeHead(500).end(error.message);
      }
    });
    server.once('error', reject);
    server.listen(PORT, HOST, () => resolve(server));
  });
}

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex.match(/[0-9a-f]{2}/gi).map((channel) => parseInt(channel, 16) / 255);
    const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function compositeColor(surface, underlay, opacity) {
  const top = surface.match(/[0-9a-f]{2}/gi).map((channel) => parseInt(channel, 16));
  const bottom = underlay.match(/[0-9a-f]{2}/gi).map((channel) => parseInt(channel, 16));
  return '#' + top.map((channel, index) => Math.round(channel * opacity + bottom[index] * (1 - opacity)).toString(16).padStart(2, '0')).join('');
}

async function waitForPaint(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

(async () => {
  const server = await startServer();
  let browser;
  let failed = false;
  const check = (condition, message) => {
    if (!condition) {
      failed = true;
      console.error('FAIL ' + message);
    }
  };

  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    for (const viewport of VIEWPORTS) {
      await page.setViewport({ width: viewport.width, height: viewport.height, deviceScaleFactor: 1 });
      for (const prefix of ['', '/ar']) {
        const localizedRoutes = ROUTES.map((route) => prefix + route);
        for (const route of localizedRoutes) {
          const routeLabel = `${route} @ ${viewport.label}`;
        await page.goto(`http://${HOST}:${PORT}${route}`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#appleDock[data-nsc-dock-ready="true"]');
        await waitForPaint(page);
        const hashes = await page.$$eval('.dock-item[data-route]', (items) => items.map((item) => item.getAttribute('href')).filter((href) => href.includes('#')));
        check(hashes.length === 0, `${routeLabel}: Dock contains hash links (${hashes.join(', ')})`);
        const initial = await page.evaluate(() => {
          const title = document.querySelector('.route-hero-banner h1') || document.querySelector('main h1');
          const header = document.querySelector('.site-header');
          const titleRect = title && title.getBoundingClientRect();
          const headerRect = header && header.getBoundingClientRect();
          const hero = document.querySelector('.route-hero-banner');
          const progress = document.querySelector('#progress');
          const progressStyle = progress && getComputedStyle(progress);
          const heroImage = document.querySelector('.dental-home-hero .hero-bg img#heroImg');
          const heroImageStyle = heroImage && getComputedStyle(heroImage);
          const dividerStyle = hero && getComputedStyle(hero, '::before');
          const dock = document.querySelector('.apple-dock');
          const cachedResources = Array.from(document.querySelectorAll('link[href], script[src]')).filter((element) => {
            const url = element.href || element.src;
            return /\/(?:styles\.css|header\.css|assets\/site\.css|assets\/site\.js)$/.test(new URL(url, location.href).pathname);
          });
          const revealTargets = Array.from(document.querySelectorAll('main .ns-reveal-target'));
          const hiddenAboveFold = revealTargets.filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight && Number(getComputedStyle(element).opacity) < 0.99;
          }).length;
          return {
            scrollY,
            titleVisible: !!titleRect && titleRect.top >= (headerRect ? headerRect.bottom : 0) && titleRect.bottom <= innerHeight,
            titleOpacity: title ? getComputedStyle(title).opacity : null,
            revealReady: document.documentElement.classList.contains('ns-reveal-ready'),
            revealCount: revealTargets.length,
            hiddenAboveFold,
            cacheVersioned: cachedResources.length > 0 && cachedResources.every((element) => new URL(element.href || element.src, location.href).searchParams.get('v') === '20261225-16'),
            supportsScrollTimeline: CSS.supports('animation-timeline: scroll()'),
            supportsViewTimeline: CSS.supports('animation-timeline: view()'),
            supportsViewTransitions: CSS.supports('view-transition-name: nsc-header'),
            progressPosition: progressStyle && progressStyle.position,
            progressHeight: progressStyle && progressStyle.height,
            progressAnimation: progressStyle && progressStyle.animationName,
            progressTimeline: progressStyle && progressStyle.animationTimeline,
            heroImageAnimation: heroImageStyle && heroImageStyle.animationName,
            heroImageTimeline: heroImageStyle && heroImageStyle.animationTimeline,
            dividerGlintAnimation: dividerStyle && dividerStyle.animationName,
            headerViewTransitionName: header && getComputedStyle(header).viewTransitionName,
            dockViewTransitionName: dock && getComputedStyle(dock).viewTransitionName,
            heroTop: hero ? hero.getBoundingClientRect().top : null,
            htmlOverflowX: getComputedStyle(document.documentElement).overflowX,
            bodyOverflowX: getComputedStyle(document.body).overflowX,
            overflowX: document.documentElement.scrollWidth > innerWidth
          };
        });
        check(initial.scrollY === 0, `${routeLabel}: expected initial scrollY 0, got ${initial.scrollY}`);
        check(initial.titleVisible, `${routeLabel}: H1 is not fully visible below the floating header`);
        check(initial.titleOpacity === '1', `${routeLabel}: H1 is not immediately visible (opacity ${initial.titleOpacity})`);
        check(initial.revealCount > 0 && initial.revealReady, `${routeLabel}: reveal targets or initialization class are missing`);
        check(initial.hiddenAboveFold === 0, `${routeLabel}: ${initial.hiddenAboveFold} above-the-fold reveal target(s) are hidden`);
        check(initial.cacheVersioned, `${routeLabel}: a linked local CSS/JS asset is not versioned 20261225-16`);
        check(initial.progressPosition === 'fixed' && initial.progressHeight === '2px', `${routeLabel}: the progress hairline is not fixed at 2px`);
        if (initial.supportsScrollTimeline) {
          check(initial.progressAnimation.includes('nscScrollProgress') && initial.progressTimeline.includes('scroll'), `${routeLabel}: progress is not driven by a root scroll timeline`);
          if (route === `${prefix}/`) check(initial.heroImageAnimation.includes('nscHeroParallax') && initial.heroImageTimeline.includes('scroll'), `${routeLabel}: pyramid image parallax is missing its scroll timeline`);
        }
        if (initial.supportsViewTimeline && initial.heroTop !== null) {
          check(initial.dividerGlintAnimation.includes('nscDividerGlint'), `${routeLabel}: divider glint is missing its view timeline`);
        }
        if (initial.supportsViewTransitions) {
          check(initial.headerViewTransitionName === 'nsc-header', `${routeLabel}: floating header is not preserved by cross-document transitions`);
          check(initial.dockViewTransitionName === 'nsc-dock', `${routeLabel}: bottom dock is not preserved by cross-document transitions`);
        }
        check(initial.htmlOverflowX !== 'hidden' && initial.bodyOverflowX !== 'hidden', `${routeLabel}: horizontal overflow containment computed to hidden (html=${initial.htmlOverflowX}, body=${initial.bodyOverflowX})`);
        if (route.endsWith('/science/') || route.endsWith('/journey/') || route.endsWith('/packages/') || route.endsWith('/results/') || route.endsWith('/faq/')) {
          check(initial.heroTop === 0, `${routeLabel}: dark hero begins at y=${initial.heroTop}`);
        }
        check(!initial.overflowX, `${routeLabel}: horizontal overflow on initial load`);

        if (route === `${prefix}/`) {
          const headerControls = await page.evaluate(async () => {
            const pause = (duration) => new Promise((resolve) => setTimeout(resolve, duration));
            const searchTrigger = document.querySelector('#searchTrigger');
            const searchModal = document.querySelector('#searchModal');
            const searchInput = document.querySelector('#searchModalInput');
            const clearButton = document.querySelector('#searchModalClear');
            const darkModeToggle = document.querySelector('#darkModeToggle');
            const initialDark = document.documentElement.classList.contains('dark-mode');

            if (darkModeToggle) {
              darkModeToggle.click();
              var darkModeApplied = document.documentElement.classList.contains('dark-mode') !== initialDark;
              var darkModeAnnounced = darkModeToggle.getAttribute('aria-pressed') === String(!initialDark);
              darkModeToggle.click();
            }

            if (searchTrigger) {
              searchTrigger.focus();
              searchTrigger.click();
              await pause(120);
            }
            const searchOpened = !!searchModal && searchModal.classList.contains('open') && searchModal.getAttribute('aria-hidden') === 'false';
            const inputFocused = document.activeElement === searchInput;
            if (searchInput && clearButton) {
              searchInput.value = 'packages';
              searchInput.dispatchEvent(new Event('input', { bubbles: true }));
              clearButton.click();
            }
            const clearWorks = !!searchInput && !!clearButton && searchInput.value === '' && clearButton.hidden;
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));

            return {
              hasControls: !!searchTrigger && !!searchModal && !!searchInput && !!clearButton && !!darkModeToggle,
              darkModeApplied: !!darkModeToggle && darkModeApplied,
              darkModeAnnounced: !!darkModeToggle && darkModeAnnounced,
              darkModeRestored: document.documentElement.classList.contains('dark-mode') === initialDark,
              searchOpened,
              inputFocused,
              clearWorks,
              searchClosed: !!searchModal && !searchModal.classList.contains('open') && searchModal.getAttribute('aria-hidden') === 'true',
              searchFocusRestored: document.activeElement === searchTrigger
            };
          });
          check(headerControls.hasControls, `${routeLabel}: search and theme controls are incomplete`);
          check(headerControls.darkModeApplied && headerControls.darkModeAnnounced && headerControls.darkModeRestored, `${routeLabel}: dark-mode toggle state or aria-pressed is incorrect`);
          check(headerControls.searchOpened && headerControls.inputFocused && headerControls.clearWorks && headerControls.searchClosed && headerControls.searchFocusRestored, `${routeLabel}: search open, clear, close, or focus-return behavior failed`);
        }

        if (route === '/packages/') {
          const revealScroll = await page.evaluate(async () => {
            const root = document.documentElement;
            root.style.scrollBehavior = 'auto';
            const maxScroll = Math.max(0, root.scrollHeight - innerHeight);
            const step = Math.max(300, Math.round(innerHeight * 0.72));
            const pause = (duration) => new Promise((resolve) => setTimeout(resolve, duration));
            const progressAtTop = getComputedStyle(document.querySelector('#progress')).transform;
            for (let y = 0; y <= maxScroll; y += step) {
              window.scrollTo(0, y);
              await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 35)));
            }
            window.scrollTo(0, maxScroll);
            await pause(120);
            const progressAtBottom = getComputedStyle(document.querySelector('#progress')).transform;
            window.scrollTo(0, 0);
            await pause(800);
            const stuck = Array.from(document.querySelectorAll('main .ns-reveal-target')).filter((element) => {
              return element.getClientRects().length && Number(getComputedStyle(element).opacity) < 0.99;
            });
            return {
              stuck: stuck.length,
              pending: document.querySelectorAll('main .ns-reveal-pending').length,
              progressChanged: progressAtTop !== progressAtBottom
            };
          });
          check(revealScroll.stuck === 0 && revealScroll.pending === 0, `${routeLabel}: reveal items remain hidden after scrolling down and back up (${revealScroll.stuck} opacity-hidden, ${revealScroll.pending} pending)`);
          if (initial.supportsScrollTimeline) check(revealScroll.progressChanged, `${routeLabel}: scroll progress did not advance while scrolling`);
        }
      }

        await page.goto(`http://${HOST}:${PORT}${prefix}/journey/`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.dock-item[data-route="/"]');
        const targets = ['/', '/packages', '/journey', '/results', '/faq'];
        for (const target of targets) {
          const expectedPath = `${prefix}${target === '/' ? '/' : target + '/'}`;
          await new Promise((resolve) => setTimeout(resolve, 600));
          await page.click(`.dock-item[data-route="${target}"]`);
          await page.waitForFunction((pathname) => location.pathname === pathname && document.readyState !== 'loading' && document.querySelector('#appleDock[data-nsc-dock-ready="true"]'), { timeout: 10000 }, expectedPath);
          await waitForPaint(page);
          const state = await page.evaluate(() => {
            const title = document.querySelector('.route-hero-banner h1') || document.querySelector('main h1');
            const header = document.querySelector('.site-header');
            const titleRect = title && title.getBoundingClientRect();
            const headerRect = header && header.getBoundingClientRect();
            const hero = document.querySelector('.route-hero-banner');
            return {
              pathname: location.pathname,
              hash: location.hash,
              scrollY,
              titleVisible: !!titleRect && titleRect.top >= (headerRect ? headerRect.bottom : 0) && titleRect.bottom <= innerHeight,
              heroTop: hero ? hero.getBoundingClientRect().top : null,
              overflowX: document.documentElement.scrollWidth > innerWidth
            };
          });
          const dockLabel = `${prefix || '/'} Dock ${target} @ ${viewport.label}`;
          check(state.pathname === expectedPath, `${dockLabel}: expected ${expectedPath}, got ${state.pathname}`);
          check(state.hash === '', `${dockLabel}: unexpected hash ${state.hash}`);
          check(state.scrollY === 0, `${dockLabel}: expected scrollY 0, got ${state.scrollY}`);
          check(state.titleVisible, `${dockLabel}: H1 is not fully visible below the floating header`);
          if (target !== '/') check(state.heroTop === 0, `${prefix || '/'} ${target} @ ${viewport.label}: dark hero begins at y=${state.heroTop}`);
          check(!state.overflowX, `${dockLabel}: horizontal overflow`);
        }
      }
    }

    await page.goto(`http://${HOST}:${PORT}/packages/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#appleDock[data-nsc-dock-ready="true"]');
    await waitForPaint(page);
    const bfcacheReveal = await page.evaluate(() => {
      const hadPending = document.querySelectorAll('main .ns-reveal-pending').length > 0;
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      const targets = Array.from(document.querySelectorAll('main .ns-reveal-target')).filter((element) => element.getClientRects().length);
      return {
        hadPending,
        revealReady: document.documentElement.classList.contains('ns-reveal-ready'),
        pending: document.querySelectorAll('main .ns-reveal-pending').length,
        hidden: targets.filter((element) => Number(getComputedStyle(element).opacity) < 0.99 || getComputedStyle(element).visibility === 'hidden').length
      };
    });
    check(bfcacheReveal.hadPending, 'bfcache reveal test did not start with offscreen items');
    check(!bfcacheReveal.revealReady && bfcacheReveal.pending === 0 && bfcacheReveal.hidden === 0, `bfcache restore did not reveal content immediately (${bfcacheReveal.pending} pending, ${bfcacheReveal.hidden} hidden)`);

    await page.evaluate(() => localStorage.setItem('ab_hero_cta_text', 'A'));
    await page.goto(`http://${HOST}:${PORT}/ar/`, { waitUntil: 'domcontentloaded' });
    for (const variant of ['A', 'B', 'C']) {
      if (variant !== 'A') {
        await page.evaluate((value) => localStorage.setItem('ab_hero_cta_text', value), variant);
        await page.reload({ waitUntil: 'domcontentloaded' });
      }
      const cta = await page.$eval('#heroMainCta', (button) => ({
        text: button.innerText.replace(/\s+/g, ' ').trim(),
        arrow: button.querySelector('.hero-cta-arrow') && getComputedStyle(button.querySelector('.hero-cta-arrow')).transform
      }));
      const expectedText = variant === 'C' ? 'وفّر 60–75%' : 'احصل على خطتي العلاجية المجانية';
      check(cta.text.includes(expectedText), `Arabic home CTA variant ${variant} is unexpected: ${cta.text}`);
      check(!/[A-Za-z]{3,}/.test(cta.text), `Arabic home CTA variant ${variant} contains English: ${cta.text}`);
      check(cta.arrow && cta.arrow.startsWith('matrix(-1'), `Arabic home CTA variant ${variant} arrow is not flipped: ${cta.arrow}`);
    }

    await page.goto(`http://${HOST}:${PORT}/ar/packages/`, { waitUntil: 'domcontentloaded' });
    const dot = await page.$eval('.dock-item.active', (item) => {
      const style = getComputedStyle(item, '::after');
      return { height: style.height, width: style.width, top: style.top };
    });
    check(dot.height === '2px' && dot.width === '16px' && dot.top === '2px', `Arabic Dock indicator is not the top capsule: ${dot.width}x${dot.height} at ${dot.top}`);

    await page.goto(`http://${HOST}:${PORT}/ar/results/`, { waitUntil: 'domcontentloaded' });
    const heroStyle = await page.$eval('.route-hero-banner', (hero) => ({
      top: hero.getBoundingClientRect().top,
      edgeHeight: getComputedStyle(hero, '::after').height,
      shadow: getComputedStyle(hero, '::after').boxShadow,
      background: getComputedStyle(hero, '::after').backgroundImage
    }));
    check(heroStyle.top === 0, `/ar/results/: dark hero begins at y=${heroStyle.top}`);
    check(heroStyle.edgeHeight === '4px', `/ar/results/: expected 4px beveled edge, got ${heroStyle.edgeHeight}`);
    check(heroStyle.shadow !== 'none', `/ar/results/: divider depth shadow is missing`);
    const darkHeroStyle = await page.evaluate(() => {
      document.documentElement.classList.add('dark-mode');
      const hero = document.querySelector('.route-hero-banner');
      const edge = getComputedStyle(hero, '::after');
      return {
        background: edge.backgroundImage,
        shadow: edge.boxShadow,
        overflowX: document.documentElement.scrollWidth > innerWidth
      };
    });
    check(darkHeroStyle.shadow !== heroStyle.shadow, '/ar/results/: dark-mode divider shadow did not change');
    check(darkHeroStyle.background !== heroStyle.background, '/ar/results/: dark-mode divider highlight did not change');
    check(!darkHeroStyle.overflowX, '/ar/results/: horizontal overflow in dark mode');

    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await page.goto(`http://${HOST}:${PORT}/packages/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#appleDock[data-nsc-dock-ready="true"]');
    await waitForPaint(page);
    const reducedMotion = await page.evaluate(() => {
      const candidates = Array.from(document.querySelectorAll('main .card, main .reveal, main .reveal-item, main .stagger > *, main .reveal-stagger > *'));
      const rendered = candidates.filter((element) => element.getClientRects().length);
      return {
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
        revealReady: document.documentElement.classList.contains('ns-reveal-ready'),
        hidden: rendered.filter((element) => Number(getComputedStyle(element).opacity) < 0.99).length,
        heroOpacity: getComputedStyle(document.querySelector('main h1')).opacity
      };
    });
    check(reducedMotion.reduced, 'reduced-motion media feature was not emulated');
    check(!reducedMotion.revealReady && reducedMotion.hidden === 0, `reduced motion left reveal items hidden (${reducedMotion.hidden})`);
    check(reducedMotion.heroOpacity === '1', `reduced motion hid the hero heading (opacity ${reducedMotion.heroOpacity})`);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

    const contrastPairs = [
      ['header light over white', '#1F2A36', compositeColor('#FAF8F4', '#FFFFFF', 0.90)],
      ['header light over hero', '#1F2A36', compositeColor('#FAF8F4', '#0F1722', 0.90)],
      ['header dark over light', '#F6F3EE', compositeColor('#0B121B', '#FBFAF7', 0.78)],
      ['Dock light over hero', '#263544', compositeColor('#FCFBF8', '#0F1722', 0.94)],
      ['Dock dark over light', '#F3EFE7', compositeColor('#0B0F14', '#FCFBF8', 0.94)],
      ['Dock active light', '#3B2A12', '#E7DAC0'],
      ['Dock active dark', '#FFF4D6', '#3A2F1D'],
      ['main CTA', '#1F2A36', '#AE9164']
    ];
    contrastPairs.forEach(([name, foreground, background]) => {
      const ratio = contrastRatio(foreground, background);
      check(ratio >= 4.5, `${name}: contrast ${ratio.toFixed(2)}:1 is below 4.5:1`);
      console.log(`Contrast ${name}: ${ratio.toFixed(2)}:1`);
    });

    if (failed) process.exitCode = 1;
    else console.log('PASS UI audit v2: 390x844 and 360x800 EN/AR routes; Dock navigation, header/search/theme, hero clearance, RTL CTA, divider, Arabic active indicator, scroll reveals, bfcache, reduced motion, and overflow');
  } catch (error) {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})();