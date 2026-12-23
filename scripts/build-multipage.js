#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DOMAIN = 'https://nilesmileconcierge.com';

// Read Phase 1 2026 design tokens from assets/site.css (preserve at end of bundle)
const existingSiteCss = fs.readFileSync(path.join(ROOT, 'assets', 'site.css'), 'utf8');
const phase1Marker = '/* ═══ PHASE 1 2026 TOKENS';
const phase1Tokens = existingSiteCss.includes(phase1Marker)
  ? existingSiteCss.slice(existingSiteCss.indexOf(phase1Marker))
  : `/* ═══ PHASE 1 2026 TOKENS ═══ */\n${existingSiteCss}`;

const ROUTES = [
  {
    key: 'home',
    enPath: '/',
    arPath: '/ar/',
    enFile: 'index.html',
    arFile: 'ar/index.html',
    enTitle: 'Nile Smile Concierge | Affordable Dental Implants in Egypt for AU, US, CA & UK Patients',
    arTitle: 'زراعة أسنان في القاهرة من 2,250 ريال | نايل سمايل كونسيرج',
    enDesc: 'Founding Cohort — 20 patients only. Affordable All-on-4 implants & full-mouth restoration in Cairo, Egypt. Save 60–75% vs US, CA, UK & AU prices.',
    arDesc: 'زراعة أسنان سويسرية في القاهرة لمرضى الخليج. الفك الكامل من 16,800 ريال بدلاً من 190,000 في الرياض. وفر 65% + ضمان مدى الحياة + كونسيرج VIP.',
    sections: ['hero', 'price-anchor', 'top-tier', 'trust-stats', 'trust', 'global-patients', 'founder', 'team', 'who-for', 'xray-before-travel', 'consult']
  },
  {
    key: 'packages',
    enPath: '/packages/',
    arPath: '/ar/packages/',
    enFile: 'packages/index.html',
    arFile: 'ar/packages/index.html',
    enTitle: 'Packages, Pricing & Savings Estimator | Nile Smile Concierge',
    arTitle: 'الباقات والأسعار وحاسبة التوفير | نايل سمايل كونسيرج',
    enDesc: 'Compare transparent All-on-4, All-on-6, zirconia crown, and Implant Rescue packages in Cairo. Calculate your exact savings vs US, UK, AU & Gulf clinics.',
    arDesc: 'قارن باقات زراعة الأسنان والفك الكامل All-on-4 وتيجان الزيركون في القاهرة واحسب توفيرك مقارنة بأسعار الخليج وتركيا.',
    sections: ['packages', 'turkey-rescue', 'comparison', 'destination-comparison', 'estimator', 'savings', 'payment']
  },
  {
    key: 'results',
    enPath: '/results/',
    arPath: '/ar/results/',
    enFile: 'results/index.html',
    arFile: 'ar/results/index.html',
    enTitle: 'Clinical Cases & Patient Stories | Nile Smile Concierge',
    arTitle: 'الحالات السريرية وقصص المرضى | نايل سمايل كونسيرج',
    enDesc: 'Inspect documented clinical before-and-after cases and read verified Gulf & international patient stories.',
    arDesc: 'تصفح حالات قبل وبعد السريرية الموثقة واقرأ قصص مرضانا من دول الخليج.',
    sections: ['results', 'reviews', 'peace-of-mind']
  },
  {
    key: 'science',
    enPath: '/science/',
    arPath: '/ar/science/',
    enFile: 'science/index.html',
    arFile: 'ar/science/index.html',
    enTitle: 'Clinical Science, Implant Systems & Guarantees | Nile Smile Concierge',
    arTitle: 'العلم السريري وأنظمة الزراعة والضمانات | نايل سمايل كونسيرج',
    enDesc: 'Explore Swiss Straumann & Nobel Biocare implant systems, 3D CBCT digital planning, sterilization protocols, bone grafts, and written lifetime warranties.',
    arDesc: 'تعرف على أنظمة الزراعة السويسرية Straumann و Nobel، والتخطيط الرقمي ثلاثي الأبعاد، وبروتوكولات التعقيم، والضمانات المكتوبة.',
    sections: ['science', 'implant-systems', 'technology-stack', 'brutal-truth', 'surface-material', 'clinical-protocol', 'cost-of-cheap', 'warranty-truth', 'doctor-credentials', 'verify-us', 'bone-graft', 'crown-materials', 'orthodontics', 'academic', 'guarantees', 'implant-passport']
  },
  {
    key: 'journey',
    enPath: '/journey/',
    arPath: '/ar/journey/',
    enFile: 'journey/index.html',
    arFile: 'ar/journey/index.html',
    enTitle: 'Patient Journey, Comfort & Cairo Concierge | Nile Smile Concierge',
    arTitle: 'رحلة المريض والراحة والكونسيرج في القاهرة | نايل سمايل كونسيرج',
    enDesc: 'Step-by-step Cairo treatment timeline, IV sedation comfort, VIP airport-to-clinic concierge, recovery guidance, and legal transparency.',
    arDesc: 'الجدول الزمني للعلاج في القاهرة، خيارات التهدئة المريحة، الاستقبال من المطار، الإقامة والنقاهة، والشفافية القانونية.',
    sections: ['comfort', 'travel', 'why-egypt', 'why-prices', 'travel-addons', 'journey', 'timeline', 'recovery', 'discover-egypt', 'curated-tours', 'location', 'risks', 'expectations', 'legal']
  },
  {
    key: 'faq',
    enPath: '/faq/',
    arPath: '/ar/faq/',
    enFile: 'faq/index.html',
    arFile: 'ar/faq/index.html',
    enTitle: 'Frequently Asked Questions | Nile Smile Concierge',
    arTitle: 'الأسئلة الشائعة | نايل سمايل كونسيرج',
    enDesc: 'Answers on dental implant safety, sterilization, timelines, warranties, payment terms, and travel coordination in Cairo.',
    arDesc: 'إجابات شاملة حول أمان زراعة الأسنان، التعقيم، المدة الزمنية، الضمانات، شروط الدفع، وتنسيق السفر إلى القاهرة.',
    sections: ['faq']
  }
];

// Build section -> route lookup
const SECTION_ROUTE = {};
for (const r of ROUTES) {
  for (const s of r.sections) {
    SECTION_ROUTE[s] = r;
  }
}
// Extra sub-IDs inside sections
SECTION_ROUTE['patient-stories'] = SECTION_ROUTE['results'];
SECTION_ROUTE['main'] = SECTION_ROUTE['home'];

function parseSections(mainHtml) {
  const sections = {};
  // Capture Hero first (<section class="hero"> ... </section>)
  const heroMatch = mainHtml.match(/<section\b[^>]*class="hero"[^>]*>[\s\S]*?<\/section>/);
  if (heroMatch) {
    sections['hero'] = heroMatch[0];
  }
  // Capture all <section id="...">...</section>
  const secRegex = /<section\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/section>/g;
  let m;
  while ((m = secRegex.exec(mainHtml)) !== null) {
    sections[m[1]] = m[0];
  }
  return sections;
}

function extractInlineStylesAndScripts(html, lang) {
  const styles = [];
  const scripts = [];

  // Extract all <style>...</style> EXCEPT viewTransitionsStyles
  let cleaned = html.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/g, (full, attrs, body) => {
    if (attrs.includes('viewTransitionsStyles')) {
      return full;
    }
    const idMatch = attrs.match(/id="([^"]+)"/);
    const label = idMatch ? idMatch[1] : 'inline';
    // Scope Arabic emergency/typography blocks to [dir="rtl"] so they don't affect EN
    let css = body.trim();
    if (lang === 'ar' && (label === 'PremiumGulfTypography' || label === 'finalArabicMobileFix' || label === 'darkModeContrast')) {
      styles.push(`/* [${lang}:${label}] */\n${css}`);
    } else if (lang === 'en') {
      styles.push(`/* [${lang}:${label}] */\n${css}`);
    }
    return '';
  });

  // Extract inline <script>...</script> EXCEPT GTM head, application/ld+json, importmap, module
  cleaned = cleaned.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (full, attrs, body) => {
    if (
      /\bsrc=/.test(attrs) ||
      attrs.includes('application/ld+json') ||
      attrs.includes('importmap') ||
      attrs.includes('type="module"') ||
      body.includes('GTM-N68QQVKV') ||
      body.includes('window.loadAnalytics')
    ) {
      return full;
    }
    const idMatch = attrs.match(/id="([^"]+)"/);
    const label = idMatch ? idMatch[1] : 'inline';
    if (lang === 'en') {
      scripts.push(`/* [${label}] */\ntry {\n${body.trim()}\n} catch (e) { console.warn('[NSC:${label}]', e); }`);
    }
    return '';
  });

  return { cleaned, styles, scripts };
}

function normalizeRootPaths(html) {
  // Ensure root-relative paths for assets so /packages/, /ar/packages/, etc. resolve cleanly
  return html
    .replace(/\b(href|src)="images\//g, '$1="/images/')
    .replace(/\b(href|src)="assets\//g, '$1="/assets/')
    .replace(/\bhref="styles\.css/g, 'href="/styles.css')
    .replace(/\bhref="header\.css/g, 'href="/header.css')
    .replace(/\bhref="favicon/g, 'href="/favicon')
    .replace(/\bhref="apple-touch-icon/g, 'href="/apple-touch-icon')
    .replace(/\bhref="site\.webmanifest"/g, 'href="/site.webmanifest"')
    .replace(/\bhref="Nile-Smile-Guide-2026\.pdf"/g, 'href="/Nile-Smile-Guide-2026.pdf"');
}

function rewriteCrossPageAnchors(html, currentRoute, isAr) {
  const prefix = isAr ? 'arPath' : 'enPath';
  return html.replace(/href="#([a-zA-Z0-9_-]+)"/g, (full, id) => {
    if (id === 'main') {
      return currentRoute.key === 'home' ? 'href="#main"' : `href="${currentRoute[prefix] === '/ar/' || currentRoute[prefix] === '/' ? currentRoute[prefix] : (isAr ? '/ar/' : '/')}"`;
    }
    if (currentRoute.sections.includes(id) || (currentRoute.key === 'results' && id === 'patient-stories')) {
      return full; // Same page anchor
    }
    const target = SECTION_ROUTE[id];
    if (target) {
      return `href="${target[prefix]}#${id}"`;
    }
    return full;
  });
}

function buildExploreHub(isAr) {
  if (isAr) {
    return `
<section id="explore-hub" class="section bg-nile-beige reveal">
  <div class="container">
    <div class="text-center max-w-3xl mx-auto mb-12">
      <p class="eyebrow mb-4">استكشف الدليل الكامل</p>
      <h2 class="text-nile-blue mb-5" style="font-size:clamp(1.75rem,4vw,2.5rem)">كل ما تحتاج معرفته قبل سفرك إلى القاهرة</h2>
      <p class="text-nile-muted">وزعنا التفاصيل الطبية واللوجستية في صفحات مركزة وسريعة التصفح لتجد إجابتك في ثوانٍ.</p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <a href="/ar/packages/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">الأسعار والباقات</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">الباقات وحاسبة التوفير</h3>
        <p class="text-sm text-nile-muted">قارن باقات All-on-4 والزيركون وتصحيح الزراعات واحسب توفيرك بالريال والدولار.</p>
      </a>
      <a href="/ar/results/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">النتائج الموثقة</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">الحالات السريرية وقصص المرضى</h3>
        <p class="text-sm text-nile-muted">استعرض صور قبل وبعد السريرية وتجارب مرضانا من السعودية والإمارات والكويت.</p>
      </a>
      <a href="/ar/science/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">المعايير الطبية</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">أنظمة الزراعة والضمانات</h3>
        <p class="text-sm text-nile-muted">تفاصيل زرعات Straumann و Nobel، جواز الزراعة الموثق، وبروتوكولات التعقيم.</p>
      </a>
      <a href="/ar/journey/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">الرحلة والراحة</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">رحلة المريض في القاهرة</h3>
        <p class="text-sm text-nile-muted">الجدول الزمني، التهدئة الوريدية، استقبال المطار VIP، والنقاهة الفندقية.</p>
      </a>
      <a href="/ar/faq/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">إجابات واضحة</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">الأسئلة الشائعة</h3>
        <p class="text-sm text-nile-muted">إجابات شفافة عن الأمان الطبي، الضمان، المدة الزمنية، وطرق الدفع.</p>
      </a>
    </div>
  </div>
</section>`;
  }
  return `
<section id="explore-hub" class="section bg-nile-beige reveal">
  <div class="container">
    <div class="text-center max-w-3xl mx-auto mb-12">
      <p class="eyebrow mb-4">Explore Complete Guide</p>
      <h2 class="text-nile-blue mb-5" style="font-size:clamp(1.75rem,4vw,2.5rem)">Everything You Need Before Flying to Cairo</h2>
      <p class="text-nile-muted">Every clinical protocol, transparent package table, and concierge detail is organized into fast, focused pages.</p>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <a href="/packages/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">Pricing &amp; Calculators</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">Packages &amp; Savings Estimator</h3>
        <p class="text-sm text-nile-muted">Compare All-on-4, zirconia, and Implant Rescue tiers plus live cost comparisons.</p>
      </a>
      <a href="/results/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">Verified Proof</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">Clinical Cases &amp; Patient Stories</h3>
        <p class="text-sm text-nile-muted">Inspect interactive before/after clinical cases and read verified patient reviews.</p>
      </a>
      <a href="/science/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">Clinical Standards</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">Implant Systems &amp; Warranties</h3>
        <p class="text-sm text-nile-muted">Swiss Straumann &amp; Nobel specs, 3D CBCT planning, Implant Passport, and written warranties.</p>
      </a>
      <a href="/journey/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">Travel &amp; Comfort</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">Cairo Patient Journey</h3>
        <p class="text-sm text-nile-muted">Day-by-day treatment timeline, IV sedation options, VIP transfers, and recovery care.</p>
      </a>
      <a href="/faq/" class="card card-top-gold p-7 block hover:no-underline">
        <p class="eyebrow mb-2">Direct Answers</p>
        <h3 class="font-serif text-xl text-nile-blue mb-2">Frequently Asked Questions</h3>
        <p class="text-sm text-nile-muted">Clear answers on safety, sterilization, second visits, payment terms, and follow-up.</p>
      </a>
    </div>
  </div>
</section>`;
}

function buildSubpageNav(currentRoute, isAr) {
  const links = ROUTES.map((r) => {
    const href = isAr ? r.arPath : r.enPath;
    const labels = {
      home: isAr ? 'الرئيسية' : 'Home',
      packages: isAr ? 'الباقات والأسعار' : 'Packages',
      results: isAr ? 'النتائج والقصص' : 'Results',
      science: isAr ? 'العلم والضمان' : 'Science',
      journey: isAr ? 'رحلة المريض' : 'Journey',
      faq: isAr ? 'الأسئلة الشائعة' : 'FAQ'
    };
    const active = r.key === currentRoute.key ? 'font-bold text-nile-gold underline underline-offset-4' : 'text-nile-muted hover:text-nile-blue';
    return `<a href="${href}" class="text-xs sm:text-sm whitespace-nowrap transition ${active}">${labels[r.key]}</a>`;
  }).join('\n      ');
  return `<nav aria-label="${isAr ? 'تصفح الأقسام' : 'Section navigation'}" class="border-b border-nile-gold/20 bg-nile-beige/60 py-3 px-4">
    <div class="container flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
      ${links}
    </div>
  </nav>`;
}

function updateHeadSeo(headHtml, route, isAr) {
  const selfUrl = DOMAIN + (isAr ? route.arPath : route.enPath);
  const enUrl = DOMAIN + route.enPath;
  const arUrl = DOMAIN + route.arPath;
  const title = isAr ? route.arTitle : route.enTitle;
  const desc = isAr ? route.arDesc : route.enDesc;

  let h = headHtml;
  h = h.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);
  h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${desc}">`);
  h = h.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${selfUrl}">`);
  h = h.replace(/<link rel="alternate" hreflang="en" href="[^"]*">/, `<link rel="alternate" hreflang="en" href="${enUrl}">`);
  h = h.replace(/<link rel="alternate" hreflang="ar" href="[^"]*">/, `<link rel="alternate" hreflang="ar" href="${arUrl}">`);
  h = h.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/, `<link rel="alternate" hreflang="x-default" href="${enUrl}">`);
  h = h.replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${selfUrl}">`);
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${desc}">`);

  // Inject site.js defer & ensure site.css is in <head>
  if (!h.includes('/assets/site.css')) {
    h = h.replace(/<link rel="stylesheet" href="\/header\.css[^"]*">/, (m) => `${m}\n<link rel="stylesheet" href="/assets/site.css?v=20261223-2">`);
  } else {
    h = h.replace(/\/assets\/site\.css\?v=[^"]*/g, '/assets/site.css?v=20261223-2');
  }

  // Add hash-router fallback on Home pages for legacy /#section links
  if (route.key === 'home') {
    const mapObj = {};
    for (const r of ROUTES) {
      if (r.key === 'home') continue;
      const targetPath = isAr ? r.arPath : r.enPath;
      for (const s of r.sections) mapObj[s] = targetPath;
    }
    mapObj['patient-stories'] = isAr ? '/ar/results/' : '/results/';
    const routerScript = `<script>(function(){var h=(location.hash||'').replace(/^#/,'');if(!h)return;var m=${JSON.stringify(mapObj)};if(m[h]){location.replace(m[h]+'#'+h);}})();</script>`;
    h = h.replace('</head>', `${routerScript}\n</head>`);
  }

  return h;
}

function updateLangSwitcher(headerHtml, route, isAr) {
  if (isAr) {
    return headerHtml.replace(/href="\/"([^>]*class="icon-btn lang-btn")/, `href="${route.enPath}"$1`);
  }
  return headerHtml.replace(/href="\/ar\/"([^>]*class="icon-btn lang-btn")/, `href="${route.arPath}"$1`);
}

function processSource(filePath, lang) {
  const raw = fs.readFileSync(path.join(ROOT, filePath), 'utf8');
  const { cleaned, styles, scripts } = extractInlineStylesAndScripts(raw, lang);
  const mainStart = cleaned.indexOf('<main id="main">');
  const mainEnd = cleaned.indexOf('</main>');
  const headEnd = cleaned.indexOf('</head>');

  const head = cleaned.slice(0, headEnd + 7);
  const preMain = cleaned.slice(headEnd + 7, mainStart);
  const mainBody = cleaned.slice(mainStart + '<main id="main">'.length, mainEnd);
  const postMain = cleaned.slice(mainEnd + '</main>'.length);

  return {
    head: normalizeRootPaths(head),
    preMain: normalizeRootPaths(preMain),
    sections: parseSections(normalizeRootPaths(mainBody)),
    postMain: normalizeRootPaths(postMain),
    styles,
    scripts
  };
}

const en = processSource('index.html', 'en');
const ar = processSource('ar/index.html', 'ar');

// Write combined assets/site.css (extracted shared styles + Phase 1 2026 tokens at end)
const combinedCss = [
  '/* ═══ NILE SMILE CONCIERGE — SHARED SITE CSS ═══ */',
  ...en.styles,
  ...ar.styles,
  '',
  phase1Tokens
].join('\n\n');
fs.writeFileSync(path.join(ROOT, 'assets', 'site.css'), combinedCss, 'utf8');

// Write combined assets/site.js
const combinedJs = [
  '/* ═══ NILE SMILE CONCIERGE — SHARED SITE JS ═══ */',
  ...en.scripts
].join('\n\n');
fs.writeFileSync(path.join(ROOT, 'assets', 'site.js'), combinedJs, 'utf8');

// Generate all 12 pages
for (const route of ROUTES) {
  for (const isAr of [false, true]) {
    const src = isAr ? ar : en;
    const outFile = path.join(ROOT, isAr ? route.arFile : route.enFile);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });

    const head = updateHeadSeo(src.head, route, isAr);
    const preMain = updateLangSwitcher(src.preMain, route, isAr);
    const subNav = route.key === 'home' ? '' : buildSubpageNav(route, isAr);

    let mainChunks = route.sections
      .map((id) => src.sections[id] || '')
      .filter(Boolean);

    if (route.key === 'home') {
      mainChunks.splice(mainChunks.length - 1, 0, buildExploreHub(isAr));
    }

    let fullHtml = [
      head,
      preMain,
      subNav,
      '<main id="main">',
      mainChunks.join('\n\n'),
      '</main>',
      src.postMain.replace('</body>', '<script src="/assets/site.js?v=20261223-1" defer></script>\n</body>')
    ].join('\n');

    fullHtml = rewriteCrossPageAnchors(fullHtml, route, isAr);
    fs.writeFileSync(outFile, fullHtml, 'utf8');
  }
}

// Write updated sitemap.xml
const sitemapUrls = ROUTES.flatMap((r) => [
  `  <url>
    <loc>${DOMAIN}${r.enPath}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${DOMAIN}${r.enPath}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="${DOMAIN}${r.arPath}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${DOMAIN}${r.enPath}"/>
  </url>`,
  `  <url>
    <loc>${DOMAIN}${r.arPath}</loc>
    <xhtml:link rel="alternate" hreflang="ar" href="${DOMAIN}${r.arPath}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${DOMAIN}${r.enPath}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${DOMAIN}${r.enPath}"/>
  </url>`
]).join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapUrls}
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf8');

// Legacy AR .html redirects
const legacyRedirects = [
  { file: 'ar/faq.html', target: '/ar/faq/', title: 'الأسئلة الشائعة | نايل سمايل كونسيرج' },
  { file: 'ar/science.html', target: '/ar/science/', title: 'العلم السريري والضمانات | نايل سمايل كونسيرج' },
  { file: 'ar/comfort.html', target: '/ar/journey/#comfort', title: 'الراحة والتهدئة | نايل سمايل كونسيرج' },
  { file: 'ar/destination.html', target: '/ar/journey/', title: 'رحلة المريض في القاهرة | نايل سمايل كونسيرج' }
];
for (const red of legacyRedirects) {
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${red.title}</title>
  <link rel="canonical" href="${DOMAIN}${red.target}">
  <meta http-equiv="refresh" content="0; url=${red.target}">
  <script>location.replace(${JSON.stringify(red.target)});</script>
</head>
<body>
  <p>جاري التحويل إلى <a href="${red.target}">${red.target}</a>...</p>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, red.file), html, 'utf8');
}

console.log('Multi-page build complete: 12 pages + assets/site.css + assets/site.js + sitemap.xml + 4 legacy redirects.');
