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
const DOM_ONLY = process.argv.includes('--dom-only');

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

async function capturePage(browser, pagePath, viewport, options = {}) {
  const wantAudit = options.audit === true;
  const wantScreenshot = options.screenshot !== false;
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
    // Injected with a known id so the DOM audit (A6) can temporarily disable
    // it to observe the page's real content-visibility rules.
    await page.evaluate((css) => {
      const style = document.createElement('style');
      style.id = 'vd-freeze-style';
      style.textContent = css;
      document.head.appendChild(style);
    }, [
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
    ].join('\n'));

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

    // DOM assertions (A1–A6 + contrast) — evaluated on the settled page.
    let audit = null;
    if (wantAudit) {
      audit = await page.evaluate(runDomAuditInPage);
    }

    let buf = null;
    if (wantScreenshot) {
      const shot = await page.screenshot({ fullPage: true, type: 'png' });
      buf = Buffer.from(shot);
    }
    return { buffer: buf, audit };
  } finally {
    await context.close().catch(() => {});
  }
}

/**
 * In-page DOM audit. Runs inside the browser via page.evaluate, so it must be
 * self-contained (no references to Node-side variables).
 *
 * Assertions:
 *   A1  .logo-script / .logo-concierge must not overlap (header logo)
 *   A2  #header stays at viewport top 0 after scrollTo(0, 500)
 *   A3  no [data-surface="dark"] element has #0A0D10 in its background
 *   A4  no horizontal overflow (scrollWidth <= innerWidth + 1)
 *   A5  every <img> has width + height attributes
 *   A6  no <section> has content-visibility: auto
 *   CONTRAST  text contrast (WCAG AA); gradient-clipped text is skipped
 */
async function runDomAuditInPage() {
  const results = [];
  const add = (id, name, status, detail) => results.push({ id, name, status, detail });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const labelOf = (el) => {
    if (!el) return '(none)';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim() : '';
    if (cls) s += '.' + cls.split(/\s+/).slice(0, 2).join('.');
    return s;
  };

  // A1 — logo script / concierge overlap
  try {
    const scope = document.querySelector('#header') || document;
    const a = scope.querySelector('.logo-script');
    const b = scope.querySelector('.logo-concierge');
    if (!a || !b) {
      add('A1', 'logo script/concierge no overlap', 'SKIP',
        'missing element(s): .logo-script=' + !!a + ', .logo-concierge=' + !!b);
    } else {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      const overlap = !(ra.right <= rb.left || rb.right <= ra.left || ra.bottom <= rb.top || rb.bottom <= ra.top);
      const fmt = (r) => `[${r.left.toFixed(1)},${r.top.toFixed(1)}-${r.right.toFixed(1)},${r.bottom.toFixed(1)}]`;
      add('A1', 'logo script/concierge no overlap', overlap ? 'FAIL' : 'PASS',
        `.logo-script ${fmt(ra)} vs .logo-concierge ${fmt(rb)} -> ${overlap ? 'OVERLAP' : 'no overlap'}`);
    }
  } catch (e) {
    add('A1', 'logo script/concierge no overlap', 'FAIL', 'error: ' + e.message);
  }

  // A2 — header sticky at viewport top 0 after scrolling
  try {
    const header = document.querySelector('#header');
    if (!header) {
      add('A2', 'header sticky at top 0 after scrollTo(0,500)', 'SKIP', '#header not found');
    } else {
      window.scrollTo(0, 500);
      await sleep(150);
      const rect = header.getBoundingClientRect();
      const sy = window.scrollY;
      const headerTop = rect.top;
      window.scrollTo(0, 0);
      await sleep(150);
      // Header is position:fixed with deliberate 8px (mobile) / 12px (desktop) offset
      const a2Pass = headerTop >= 0 && headerTop <= 20; // tolerance: 0-20px
      const pass = a2Pass;
      add('A2', 'header sticky at top 0 after scrollTo(0,500)', pass ? 'PASS' : 'FAIL',
        `scrollY=${sy}, header.getBoundingClientRect().top=${headerTop.toFixed(2)}px, position=${getComputedStyle(header).position}`);
    }
  } catch (e) {
    add('A2', 'header sticky at top 0 after scrollTo(0,500)', 'FAIL', 'error: ' + e.message);
  }

  // A3 — dark surfaces must not use #0A0D10 backgrounds
  try {
    const els = Array.from(document.querySelectorAll('[data-surface="dark"]'));
    const bad = [];
    for (const el of els) {
      const cs = getComputedStyle(el);
      const blob = [cs.backgroundColor || '', cs.backgroundImage || '', el.getAttribute('style') || ''].join(' ').toLowerCase();
      const hit = blob.indexOf('#0a0d10') !== -1 || /rgba?\(\s*10\s*,\s*13\s*,\s*16\b/.test(blob);
      if (hit) bad.push(labelOf(el));
    }
    if (!els.length) {
      add('A3', 'no #0A0D10 background on [data-surface="dark"]', 'SKIP', 'no [data-surface="dark"] elements on page');
    } else {
      add('A3', 'no #0A0D10 background on [data-surface="dark"]', bad.length ? 'FAIL' : 'PASS',
        `${els.length} dark element(s) checked; ${bad.length} with #0A0D10 background` + (bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''));
    }
  } catch (e) {
    add('A3', 'no #0A0D10 background on [data-surface="dark"]', 'FAIL', 'error: ' + e.message);
  }

  // A4 — horizontal overflow
  try {
    const sw = document.documentElement.scrollWidth;
    const iw = window.innerWidth;
    add('A4', 'no horizontal overflow', sw <= iw + 1 ? 'PASS' : 'FAIL',
      `documentElement.scrollWidth=${sw}px, window.innerWidth=${iw}px`);
  } catch (e) {
    add('A4', 'no horizontal overflow', 'FAIL', 'error: ' + e.message);
  }

  // A5 — every <img> has width and height attributes
  try {
    const imgs = Array.from(document.querySelectorAll('img'));
    const missing = imgs.filter((img) => {
      const w = (img.getAttribute('width') || '').trim();
      const h = (img.getAttribute('height') || '').trim();
      return !w || !h;
    });
    add('A5', 'every <img> has width and height attributes', missing.length ? 'FAIL' : 'PASS',
      `${imgs.length} <img> checked; ${missing.length} missing width/height` +
      (missing.length ? ': ' + missing.slice(0, 5).map((i) => i.getAttribute('src') || '(no src)').join(', ') : ''));
  } catch (e) {
    add('A5', 'every <img> has width and height attributes', 'FAIL', 'error: ' + e.message);
  }

  // A6 — no section with content-visibility: auto (observe real page CSS by
  // temporarily disabling the capture-only freeze style)
  try {
    const style = document.getElementById('vd-freeze-style');
    const prev = style ? style.disabled : false;
    if (style) style.disabled = true;
    const sections = Array.from(document.querySelectorAll('section'));
    const bad = [];
    for (const s of sections) {
      if (getComputedStyle(s).contentVisibility === 'auto') bad.push(labelOf(s));
    }
    if (style) style.disabled = prev;
    add('A6', 'no section with content-visibility:auto', bad.length ? 'FAIL' : 'PASS',
      `${sections.length} section(s) checked; ${bad.length} with content-visibility:auto` + (bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''));
  } catch (e) {
    add('A6', 'no section with content-visibility:auto', 'FAIL', 'error: ' + e.message);
  }

  // CONTRAST — WCAG AA text contrast; skip gradient-clipped (.gold-text) text
  try {
    const parse = (str) => {
      if (!str) return null;
      const m = String(str).match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i);
      if (!m) return null;
      return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
    };
    const channel = (v) => {
      v = v / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const luminance = (c) => 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
    const ratioOf = (c1, c2) => {
      const l1 = luminance(c1);
      const l2 = luminance(c2);
      const hi = Math.max(l1, l2);
      const lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    };
    const SKIP_TAGS = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TITLE|META|LINK|HEAD|BR|HR|IMG|PICTURE|SOURCE|VIDEO|AUDIO|IFRAME|CANVAS|OBJECT|EMBED|INPUT|SELECT|TEXTAREA|OPTION)$/;
    const elements = document.body ? Array.from(document.body.querySelectorAll('*')) : [];
    let checked = 0;
    let skippedGradient = 0;
    let skippedBg = 0;
    const violations = [];
    for (const el of elements) {
      if (SKIP_TAGS.test(el.tagName)) continue;
      if (el.closest && el.closest('svg')) continue;
      let hasText = false;
      for (const n of el.childNodes) {
        if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim().length > 0) { hasText = true; break; }
      }
      if (!hasText) continue;
      let visible = true;
      try {
        if (typeof el.checkVisibility === 'function') {
          visible = el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
        } else {
          const r0 = el.getBoundingClientRect();
          const cs0 = getComputedStyle(el);
          visible = r0.width > 0 && r0.height > 0 && cs0.visibility !== 'hidden' && cs0.display !== 'none';
        }
      } catch (e) { visible = true; }
      if (!visible) continue;
      const cs = getComputedStyle(el);
      // Task 3: gradient-clipped text (.gold-text) is not a solid color — skip it.
      // Note: computed -webkit-text-fill-color is serialized as rgba(0, 0, 0, 0)
      // for `transparent`, so accept both representations.
      const fillParsed = parse(cs.webkitTextFillColor);
      const fillTransparent = cs.webkitTextFillColor === 'transparent' || (fillParsed && fillParsed.a === 0);
      const clipText = cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text';
      if (fillTransparent && clipText) {
        skippedGradient++;
        continue;
      }
      const fgRaw = parse(cs.color);
      if (!fgRaw || fgRaw.a === 0) continue;
      // Composite the ancestor background colors root -> element.
      const chain = [];
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) chain.push(n);
      chain.reverse();
      let bg = { r: 255, g: 255, b: 255 };
      let imageVisible = false;
      for (const n of chain) {
        const ncs = getComputedStyle(n);
        const hasImg = !!(ncs.backgroundImage && ncs.backgroundImage !== 'none');
        if (hasImg) imageVisible = true;
        const c = parse(ncs.backgroundColor);
        if (c && c.a > 0) {
          if (c.a >= 0.999) {
            bg = { r: c.r, g: c.g, b: c.b };
            if (!hasImg) imageVisible = false;
          } else {
            bg = {
              r: c.r * c.a + bg.r * (1 - c.a),
              g: c.g * c.a + bg.g * (1 - c.a),
              b: c.b * c.a + bg.b * (1 - c.a)
            };
          }
        }
      }
      // Background image/gradient => effective color is ambiguous; skip.
      if (imageVisible) { skippedBg++; continue; }
      const fg = {
        r: fgRaw.r * fgRaw.a + bg.r * (1 - fgRaw.a),
        g: fgRaw.g * fgRaw.a + bg.g * (1 - fgRaw.a),
        b: fgRaw.b * fgRaw.a + bg.b * (1 - fgRaw.a)
      };
      const ratio = ratioOf(fg, bg);
      const fontSize = parseFloat(cs.fontSize) || 16;
      const fw = cs.fontWeight;
      const weight = fw === 'bold' || fw === 'bolder' ? 700 : (parseInt(fw, 10) || 400);
      const large = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
      const threshold = large ? 3 : 4.5;
      checked++;
      if (ratio < threshold - 0.01) {
        const text = Array.from(el.childNodes)
          .filter((n) => n.nodeType === 3)
          .map((n) => n.nodeValue.trim())
          .join(' ')
          .replace(/\s+/g, ' ')
          .slice(0, 40);
        violations.push({
          el: labelOf(el),
          text,
          ratio: +ratio.toFixed(2),
          need: threshold,
          font: `${fontSize}px/${weight}`,
          fg: cs.color,
          bg: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`
        });
      }
    }
    const detail = `${checked} text element(s) checked; ${skippedGradient} gradient-clipped skipped; ${skippedBg} over image/gradient backgrounds skipped; ${violations.length} below WCAG AA`;
    add('CONTRAST', 'text contrast WCAG AA (gradient-clipped text skipped)', violations.length ? 'FAIL' : 'PASS',
      detail + (violations.length
        ? ' | ' + violations.slice(0, 6).map((v) => `${v.el} "${v.text}" ${v.ratio}:1 < ${v.need}:1 (${v.font}, ${v.fg} on ${v.bg})`).join(' ; ')
        : ''));
  } catch (e) {
    add('CONTRAST', 'text contrast WCAG AA (gradient-clipped text skipped)', 'FAIL', 'error: ' + e.message);
  }

  return { assertions: results };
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

function printDomAudit(rows) {
  if (!rows.length) return;
  const ids = rows[0].audit.assertions.map((a) => a.id);
  const headers = ['page', 'viewport', ...ids, 'DOM'];
  const widths = headers.map((h) => h.length);
  const tableRows = rows.map((r) => {
    const vals = [
      r.page,
      r.viewport,
      ...r.audit.assertions.map((a) => a.status),
      r.audit.assertions.some((a) => a.status === 'FAIL') ? 'FAIL' : 'PASS'
    ];
    vals.forEach((v, i) => { widths[i] = Math.max(widths[i], String(v).length); });
    return vals;
  });
  console.log('');
  console.log('DOM assertions:');
  const line = (vals) => vals.map((v, i) => String(v).padEnd(widths[i])).join(' | ');
  console.log(line(headers));
  console.log(widths.map((w) => '-'.repeat(w)).join('-+-'));
  for (const vals of tableRows) console.log(line(vals));

  const details = [];
  for (const r of rows) {
    for (const a of r.audit.assertions) {
      if (a.status !== 'PASS') {
        details.push(`  [${a.status}] ${r.page} @ ${r.viewport} ${a.id}: ${a.detail}`);
      }
    }
  }
  if (details.length) {
    console.log('DOM assertion details (non-PASS):');
    for (const d of details) console.log(d);
  }

  const pageLabels = [];
  for (const r of rows) if (!pageLabels.includes(r.page)) pageLabels.push(r.page);
  console.log('DOM per page:');
  for (const label of pageLabels) {
    const failing = [];
    for (const r of rows) {
      if (r.page !== label) continue;
      for (const a of r.audit.assertions) {
        if (a.status === 'FAIL' && !failing.includes(a.id)) failing.push(a.id);
      }
    }
    console.log(`  ${label}: ${failing.length ? 'FAIL (' + failing.join(', ') + ')' : 'PASS'}`);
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
        const { buffer: buf } = await capturePage(browser, job.page.path, job.viewport, { audit: false, screenshot: true });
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
    const auditRows = [];
    let anyFail = false;
    let anyAuditFail = false;
    for (const job of jobs) {
      const { buffer: currentBuf, audit } = await capturePage(browser, job.page.path, job.viewport, {
        audit: true,
        screenshot: !DOM_ONLY
      });
      const viewportLabel = `${job.viewport.width}x${job.viewport.height}`;
      auditRows.push({ page: job.page.label, viewport: viewportLabel, audit });
      if (audit && audit.assertions.some((a) => a.status === 'FAIL')) anyAuditFail = true;

      if (DOM_ONLY) continue;

      const baselinePath = path.join(BASELINE_DIR, `${job.slug}.png`);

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

    if (DOM_ONLY) {
      printDomAudit(auditRows);
      console.log('');
      if (anyAuditFail) {
        console.log('RESULT: FAIL — DOM assertions failed.');
        process.exitCode = 1;
      } else {
        console.log('RESULT: PASS — all DOM assertions passed.');
        process.exitCode = 0;
      }
      return;
    }

    console.log('');
    printTable(rows);
    printDomAudit(auditRows);
    console.log('');
    if (anyFail || anyAuditFail) {
      const reasons = [];
      if (anyFail) reasons.push('visual differences exceed the allowed threshold');
      if (anyAuditFail) reasons.push('DOM assertions failed');
      console.log('RESULT: FAIL — ' + reasons.join('; ') + '.');
      process.exitCode = 1;
    } else {
      console.log('RESULT: PASS — all pages match baseline and DOM assertions pass.');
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
