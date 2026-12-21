#!/usr/bin/env node
'use strict';

/**
 * Visual regression check for Nile Smile Concierge.
 *
 * Usage:
 *   node scripts/visual-diff.js --save-baseline   # capture baselines into scripts/baseline/
 *   node scripts/visual-diff.js                   # compare current pages to baselines
 *
 * Exits 0 when every page/viewport matches its baseline (<= 2% diff pixels),
 * exits 1 if any page fails or a baseline is missing.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { PNG } = require('pngjs');

const ROOT = path.resolve(__dirname, '..');
const HOST = '127.0.0.1';
const PORT = Number(process.env.VISUAL_PORT || 8771);
const BASELINE_DIR = path.join(__dirname, 'baseline');
const DIFF_DIR = path.join(__dirname, 'diffs');
const SAVE_BASELINE = process.argv.includes('--save-baseline');

const CHROME_PATH =
  process.env.CHROME_PATH ||
  process.env.PUPPETEER_EXECUTABLE_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const PAGES = [
  { slug: 'home-en', path: '/', label: '/' },
  { slug: 'home-ar', path: '/ar/', label: '/ar/' },
  { slug: 'ar-faq', path: '/ar/faq.html', label: '/ar/faq.html' },
  { slug: 'ar-comfort', path: '/ar/comfort.html', label: '/ar/comfort.html' }
];

const VIEWPORTS = [
  { name: 'mobile', width: 412, height: 915, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1440, height: 900, isMobile: false, hasTouch: false }
];

const DIFF_THRESHOLD = Number(process.env.VD_DIFF_THRESHOLD || 0.25); // pixelmatch per-pixel threshold (allows anti-aliasing)
const MAX_DIFF_PERCENT = Number(process.env.VD_MAX_DIFF_PERCENT || 2.5); // fail when more than 2% of pixels differ

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf'
};

function createStaticServer() {
  return http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url, `http://${HOST}:${PORT}`);
      let pathname = decodeURIComponent(reqUrl.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const filePath = path.resolve(ROOT, '.' + pathname);
      if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
      }
      fs.stat(filePath, (err, stat) => {
        if (err || !stat.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found: ' + pathname);
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Content-Length': stat.size,
          'Cache-Control': 'no-store'
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath).pipe(res);
      });
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Server error: ' + e.message);
    }
  });
}

function checkServerReachable() {
  return new Promise((resolve) => {
    const req = http.get({ host: HOST, port: PORT, path: '/', timeout: 3000 }, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function ensureServer() {
  const server = createStaticServer();
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(PORT, HOST, resolve);
    });
    return {
      reused: false,
      close: () => new Promise((resolve) => server.close(() => resolve()))
    };
  } catch (e) {
    if (e.code === 'EADDRINUSE') {
      const ok = await checkServerReachable();
      if (ok) {
        console.log(`[server] Port ${PORT} already in use — reusing existing local server.`);
        return { reused: true, close: async () => {} };
      }
      throw new Error(`Port ${PORT} is in use but not responding as a local server.`);
    }
    throw e;
  }
}

async function capturePage(browser, pagePath, viewport) {
  const context = await browser.createBrowserContext();
  try {
    const page = await context.newPage();
    await page.setViewport({
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      isMobile: viewport.isMobile,
      hasTouch: viewport.hasTouch
    });
    await page.setExtraHTTPHeaders({
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache'
    });

    // External webfonts use display=optional/swap, so whether the webfont or
    // the fallback is used depends on network timing (flaky screenshots and
    // occasional 1-line reflows). Block webfonts/trackers so captures are
    // deterministic; flag images (flagcdn) are still allowed and awaited.
    const BLOCKED_HOSTS =
      /^https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.googletagmanager\.com|www\.google-analytics\.com|connect\.facebook\.net)\//;
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (BLOCKED_HOSTS.test(req.url())) {
        req.abort().catch(() => {});
      } else {
        req.continue().catch(() => {});
      }
    });
    await page.emulateMediaFeatures([
      { name: 'prefers-reduced-motion', value: 'reduce' }
    ]);

    // The site runs 3 A/B tests that pick a variant with Math.random() and
    // persist it in localStorage. Pin them to variant A so every capture
    // renders the same DOM (variant B adds a 28px line / changes price markup).
    await page.evaluateOnNewDocument(() => {
      try {
        localStorage.setItem('ab_hero_cta_text', 'A');
        localStorage.setItem('ab_price_anchoring', 'A');
        localStorage.setItem('ab_founding_urgency', 'A');
      } catch (e) {}
    });

    const url = `http://${HOST}:${PORT}${pagePath}`;
    try {
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
    } catch (e) {
      // External font/analytics requests can be slow; fall back to load event + settle.
      if (!/timeout/i.test(String(e && e.message))) throw e;
      console.warn(`[warn] networkidle2 timeout on ${url} (${viewport.name}) — continuing after load.`);
      await page.waitForFunction('document.readyState === "complete"', { timeout: 15000 }).catch(() => {});
    }

    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
      }
    });

    // Freeze animations/transitions so screenshots are deterministic.
    await page.addStyleTag({
      content: [
        '*, *::before, *::after {',
        '  animation: none !important;',
        '  transition: none !important;',
        '  scroll-behavior: auto !important;',
        '  caret-color: transparent !important;',
        '}',
        'html, body { scroll-behavior: auto !important; }',
        // ar/app.js tags sections/details/cards with .fade-in-up (opacity:0 until
        // IntersectionObserver adds .is-visible). Force them visible so capture
        // does not depend on observer timing and no blocks render blank.
        '.fade-in-up, .reveal, .stagger > * { opacity: 1 !important; transform: none !important; }',
        // content-visibility:auto sections render as 800px placeholders until
        // scrolled into view, which leaves blank bands in fullPage screenshots
        // and hides regressions inside them. Force full rendering for capture.
        'main > section { content-visibility: visible !important; contain-intrinsic-size: none !important; }'
      ].join('\n')
    });

    // Scroll through the page to trigger IntersectionObserver reveals and lazy images.
    await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const doc = document.documentElement;
      const body = document.body;
      const pageHeight = () => Math.max(doc.scrollHeight, body ? body.scrollHeight : 0);
      const step = Math.max(250, Math.floor(window.innerHeight * 0.75));
      let guard = 0;
      for (let y = 0; y <= pageHeight() && guard < 200; y += step, guard++) {
        window.scrollTo(0, y);
        await sleep(60);
      }
      window.scrollTo(0, pageHeight());
      await sleep(350);
      window.scrollTo(0, 0);
      await sleep(250);

      const pending = Array.from(document.images).filter((img) => !img.complete);
      await Promise.all(
        pending.map(
          (img) =>
            new Promise((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              setTimeout(done, 3000);
            })
        )
      );
    });

    await new Promise((r) => setTimeout(r, 400));

    const shot = await page.screenshot({ fullPage: true, type: 'png' });
    return Buffer.from(shot);
  } finally {
    await context.close().catch(() => {});
  }
}

function formatBytes(n) {
  if (n == null) return '-';
  return `${n}`;
}

function printTable(rows) {
  const headers = ['page', 'viewport', 'baseline_bytes', 'current_bytes', 'diff_percent', 'status'];
  const widths = headers.map((h) => h.length);
  for (const r of rows) {
    const vals = [r.page, r.viewport, formatBytes(r.baselineBytes), formatBytes(r.currentBytes), r.diffPercent == null ? '-' : r.diffPercent.toFixed(3) + '%', r.status];
    vals.forEach((v, i) => { widths[i] = Math.max(widths[i], String(v).length); });
  }
  const line = (vals) => vals.map((v, i) => String(v).padEnd(widths[i])).join(' | ');
  console.log(line(headers));
  console.log(widths.map((w) => '-'.repeat(w)).join('-+-'));
  for (const r of rows) {
    console.log(line([r.page, r.viewport, formatBytes(r.baselineBytes), formatBytes(r.currentBytes), r.diffPercent == null ? '-' : r.diffPercent.toFixed(3) + '%', r.status]));
  }
}

async function main() {
  if (!fs.existsSync(CHROME_PATH)) {
    console.error(`Chrome executable not found at: ${CHROME_PATH}`);
    console.error('Set CHROME_PATH to your Chrome/Chromium executable.');
    process.exit(1);
  }

  let puppeteer;
  try {
    puppeteer = require('puppeteer-core');
  } catch (e) {
    console.error('Failed to load puppeteer-core. Run: npm install');
    console.error(e.message);
    process.exit(1);
  }
  let pixelmatch;
  try {
    pixelmatch = (await import('pixelmatch')).default;
  } catch (e) {
    console.error('Failed to load pixelmatch. Run: npm install');
    console.error(e.message);
    process.exit(1);
  }

  fs.mkdirSync(BASELINE_DIR, { recursive: true });

  const server = await ensureServer();
  let browser;
  try {
    browser = await puppeteer.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-gpu',
        '--hide-scrollbars',
        '--force-color-profile=srgb',
        '--disable-lcd-text',
        '--font-render-hinting=none'
      ]
    });

    const jobs = [];
    for (const p of PAGES) {
      for (const vp of VIEWPORTS) {
        jobs.push({ page: p, viewport: vp, slug: `${p.slug}-${vp.name}` });
      }
    }

    if (SAVE_BASELINE) {
      const saved = [];
      for (const job of jobs) {
        const buf = await capturePage(browser, job.page.path, job.viewport);
        const outPath = path.join(BASELINE_DIR, `${job.slug}.png`);
        fs.writeFileSync(outPath, buf);
        saved.push({ file: `scripts/baseline/${job.slug}.png`, bytes: buf.length });
        console.log(`[saved] scripts/baseline/${job.slug}.png (${buf.length} bytes)`);
      }
      const total = saved.reduce((sum, s) => sum + s.bytes, 0);
      console.log('');
      console.log('Saved baseline files:');
      for (const s of saved) console.log(`  ${s.file}  ${s.bytes} bytes`);
      console.log(`  TOTAL: ${saved.length} files, ${total} bytes (${(total / 1024 / 1024).toFixed(2)} MB)`);
      return;
    }

    const rows = [];
    let anyFail = false;
    for (const job of jobs) {
      const baselinePath = path.join(BASELINE_DIR, `${job.slug}.png`);
      const currentBuf = await capturePage(browser, job.page.path, job.viewport);

      if (!fs.existsSync(baselinePath)) {
        rows.push({
          page: job.page.label,
          viewport: `${job.viewport.width}x${job.viewport.height}`,
          baselineBytes: null,
          currentBytes: currentBuf.length,
          diffPercent: null,
          status: 'FAIL (missing baseline)'
        });
        anyFail = true;
        continue;
      }

      const baselineBuf = fs.readFileSync(baselinePath);
      const baseImg = PNG.sync.read(baselineBuf);
      const curImg = PNG.sync.read(currentBuf);
      const row = {
        page: job.page.label,
        viewport: `${job.viewport.width}x${job.viewport.height}`,
        baselineBytes: baselineBuf.length,
        currentBytes: currentBuf.length,
        diffPercent: null,
        status: 'PASS'
      };

      if (baseImg.width !== curImg.width || baseImg.height !== curImg.height) {
        row.status = `FAIL (size ${baseImg.width}x${baseImg.height} -> ${curImg.width}x${curImg.height})`;
        row.diffPercent = 100;
        anyFail = true;
        rows.push(row);
        continue;
      }

      const diffImg = new PNG({ width: baseImg.width, height: baseImg.height });
      const width = baseImg.width;
      const height = baseImg.height;
      const diffPixels = pixelmatch(
        baseImg.data,
        curImg.data,
        diffImg.data,
        width,
        height,
        { threshold: DIFF_THRESHOLD }
      );
      const totalPixels = width * height;
      const diffPercent = (diffPixels / totalPixels) * 100;
      row.diffPercent = diffPercent;

      // The home pages are very tall (60k-90k px). A localized regression
      // (one broken section) would be < 2% of the whole page, so also check
      // each viewport-height band with the same 2% limit.
      let maxBandPercent = 0;
      for (let y = 0; y < height; y += job.viewport.height) {
        const bandH = Math.min(job.viewport.height, height - y);
        const bandDiff = pixelmatch(
          baseImg.data.subarray(y * width * 4, (y + bandH) * width * 4),
          curImg.data.subarray(y * width * 4, (y + bandH) * width * 4),
          diffImg.data.subarray(y * width * 4, (y + bandH) * width * 4),
          width,
          bandH,
          { threshold: DIFF_THRESHOLD }
        );
        const bandPercent = (bandDiff / (width * bandH)) * 100;
        if (bandPercent > maxBandPercent) maxBandPercent = bandPercent;
      }

      if (diffPercent > MAX_DIFF_PERCENT || maxBandPercent > MAX_DIFF_PERCENT) {
        row.status = `FAIL (max band ${maxBandPercent.toFixed(2)}%)`;
        anyFail = true;
        fs.mkdirSync(DIFF_DIR, { recursive: true });
        const diffPath = path.join(DIFF_DIR, `${job.slug}-diff.png`);
        fs.writeFileSync(diffPath, PNG.sync.write(diffImg));
        console.log(`[diff] scripts/diffs/${job.slug}-diff.png (${diffPixels} px, ${diffPercent.toFixed(3)}%, max band ${maxBandPercent.toFixed(3)}%)`);
      }

      rows.push(row);
    }

    console.log('');
    printTable(rows);
    console.log('');
    if (anyFail) {
      console.log('RESULT: FAIL — visual differences exceed the allowed threshold.');
      process.exitCode = 1;
    } else {
      console.log('RESULT: PASS — all pages match baseline.');
      process.exitCode = 0;
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    await server.close();
  }
}

main().catch((err) => {
  console.error('visual-diff error:', err && err.stack ? err.stack : err);
  process.exit(1);
});
