'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
require('../assets/site-config.js');
const CONFIG = globalThis.NSC_SITE_CONFIG;
const PUBLIC_PATHS = [
  'index.html', 'ar', 'packages', 'results', 'science', 'journey', 'faq', 'ivf',
  'assets', 'images', 'header.css', 'styles.css', 'savings-calculator.js',
  'favicon.svg', 'favicon.ico', 'favicon-96x96.png', 'apple-touch-icon.png',
  'apple-touch-icon.webp', 'web-app-manifest-192x192.png', 'web-app-manifest-192x192.webp',
  'web-app-manifest-512x512.png', 'web-app-manifest-512x512.webp', 'site.webmanifest',
  'CNAME', '_headers', '_redirects', 'robots.txt', 'sitemap.xml'
];
const MANIFEST = path.join(ROOT, '.nsc-pages-build-manifest.json');
const CACHE_VERSION = '20261226-1';
const ROUTE_HTML = new Set([
  'index.html', 'packages/index.html', 'results/index.html', 'science/index.html', 'journey/index.html', 'faq/index.html',
  'ar/index.html', 'ar/packages/index.html', 'ar/results/index.html', 'ar/science/index.html', 'ar/journey/index.html', 'ar/faq/index.html'
]);

function commonPolicyFooter(isArabic) {
  const text = isArabic
    ? 'الباقات طبية فقط، والفندق والتنقلات إضافات اختيارية: 3 نجوم، 10 ليالٍ = 700 دولار / 2,600 ريال؛ 4 نجوم = 1,200 دولار / 4,500 ريال؛ 5 نجوم = 2,500 دولار؛ جناح 5 نجوم = 4,500 دولار. الاسترداد 100% عند عدم الأهلية السريرية بعد المراجعة، أو 90% عند الإلغاء قبل الوصول بـ30 يوماً أو أكثر (رسوم إدارية 10%). سعر الصرف المرجعي: 1 USD = 3.76 SAR.'
    : 'Packages are clinical-only; hotel + transfers are optional add-ons: 3★, 10 nights = $700 / 2,600 SAR; 4★ = $1,200 / 4,500 SAR; 5★ = $2,500; 5★ Suite = $4,500. Refund: 100% if clinically ineligible after review, or 90% for cancellation 30+ days before arrival (10% administration fee). Reference FX: 1 USD = 3.76 SAR.';
  return `<div id="nscPolicyFooter" class="container px-5 pb-6"><p class="text-xs text-gray-400" dir="${isArabic ? 'rtl' : 'ltr'}">${text}</p></div>`;
}

function anonymizeReviewCards(html, isArabic) {
  const pendingNames = ['Ahmed Al-Mutairi', 'Maryam Al-Ali', 'Youssef Al-Enezi', 'أحمد المطيري', 'مريم العلي', 'يوسف العنزي'];
  const replacement = isArabic
    ? '<article class="proof-card card overflow-hidden"><div class="proof-review"><p class="proof-disclosure">حالة سريرية سابقة لفريق العمل — مجهولة الهوية، وليست من دفعة نايل سمايل 2027</p><p class="proof-quote">تُعرض الحالات السابقة دون أسماء أو تفاصيل تعريفية. قصص دفعة التأسيس ستُنشر بعد العلاج والحصول على موافقة خطية.</p></div></article>'
    : '<article class="proof-card card overflow-hidden"><div class="proof-review"><p class="proof-disclosure">Prior team clinical practice — anonymized; not a Nile Smile 2027 cohort patient</p><p class="proof-quote">Prior-practice examples are shown without names or identifying details. Founding-cohort stories will be published only after treatment and written consent.</p></div></article>';
  html = html.replace(/<article class="proof-card card overflow-hidden">[\s\S]*?<\/article>/g, (card) => pendingNames.some((name) => card.includes(name)) ? replacement : card);
  const todo = isArabic
    ? '<!-- مراجعة موافقات قبل الإعلان: تأكيد الموافقة الخطية للأسماء أحمد المطيري ومريم العلي ويوسف العنزي؛ تبقى البطاقات مجهولة الهوية إلى حين التأكيد. -->'
    : '<!-- REVIEW CONSENT TODO before advertising: confirm written consent for Ahmed Al-Mutairi, Maryam Al-Ali, and Youssef Al-Enezi; keep public cards anonymized until confirmed. -->';
  if (!html.includes('REVIEW CONSENT TODO') && !html.includes('مراجعة موافقات قبل الإعلان')) html = html.replace('<section id="reviews"', `${todo}\n<section id="reviews"`);
  return html;
}

function canonicalizeHtml(relative, html) {
  if (!ROUTE_HTML.has(relative)) return html;
  const isArabic = relative.startsWith('ar/');
  html = html.replace(/\/header\.css\?v=[^"']+/g, `/header.css?v=${CACHE_VERSION}`)
    .replace(/\/assets\/site\.css\?v=[^"']+/g, `/assets/site.css?v=${CACHE_VERSION}`)
    .replace(/\/assets\/site\.js\?v=[^"']+/g, `/assets/site.js?v=${CACHE_VERSION}`)
    .replace(/\/favicon\.svg(?:\?v=[^"']*)?/g, '/favicon.svg?v=2')
    .replace(/initial-scale=1\.0/g, 'initial-scale=1');
  if (!html.includes('/assets/site-config.js')) {
    html = html.replace(/(<script src="\/assets\/site\.js[^>]*><\/script>)/, `<script src="/assets/site-config.js?v=${CACHE_VERSION}"></script>\n$1`);
  }
  html = html.replace(/©\s*2026(?![\d–-])/g, '© 2026–2027')
    .replace(/1 USD\s*=\s*3\.75 SAR/g, CONFIG.currency.disclaimerEn.match(/1 USD = 3\.76 SAR/)[0])
    .replace(/1 دولار\s*=\s*3\.75 ريال/g, '1 USD = 3.76 SAR')
    .replace(/3\.75\s*SAR/g, '3.76 SAR')
    .replace(/3\.75\s*ريال/g, '3.76 ريال')
    .replace(/3 tiers · 3 brands · 3 clear prices\./g, '3 tiers · transparent written pricing.')
    .replace('Turkey Rescue — $250 →', 'Rescue Case Assessment — $250 (credited toward treatment) →')
    .replace('تصحيح وإنقاذ الحالات المعقدة — 950 ريال ←', 'تقييم خطة تصحيح الحالات — 950 ريال (تُخصم من العلاج) ←')
    .replace(/(<span class="logo-concierge">)[^<]*(<\/span>)/g, '$1CONCIERGE$2')
    .replace(/Valium\s+or\s+Halcion/gi, 'a clinician-prescribed oral sedative')
    .replace(/Halcion(?:\s*\(triazolam\))?/gi, 'a clinician-prescribed oral sedative')
    .replace(/مثل Valium أو a clinician-prescribed oral sedative/gi, 'مثل مهدئ فموي يصفه الطبيب المعالج')
    .replace(/مثل Valium أو Halcion/gi, 'مثل مهدئ فموي يصفه الطبيب المعالج')
    .replace(/USD 5,000\?9,000/g, 'USD 5,000–9,000')
    .replace(/USD 20,000\?40,000/g, 'USD 20,000–40,000')
    .replace(/\$5,000\?\$9,000/g, '$5,000–$9,000')
    .replace(/\$5,400\?\$9,900/g, '$5,400–$9,900');

  /* AR journey nav label intentionally left unchanged until confirmed */
  if (!html.includes('id="nscStaticCounters"')) {
    html = html.replace('</head>', '<style id="nscStaticCounters">.css-counter::after{display:none!important}</style>\n</head>');
  }

  if (relative === 'index.html') {
    html = html.replace('3 Tiers — Korean Essential · European Premium · Swiss Signature.', '3 Tiers — Korean Essential · European Premium · Swiss/US Signature.')
      .replace('All-on-4 from <span class="gold-text">$4,490</span>', 'All-on-4 from <span class="gold-text">$4,490</span>')
      .replace('Straumann Swiss · Nobel Biocare · Bego German.', 'Korean Essential · European Premium · Swiss/US Signature.')
      .replace('2-Tier Written Warranty</span>', 'Tiered Written Warranty</span>');
  }
  if (relative === 'ar/index.html') {
    html = html.replace('زراعة الفكين الكاملة <span class="gold-text">بمعايير سويسرية</span>', 'زراعة الفكين الكاملة <span class="gold-text">بخيارات أوروبية وسويسرية واضحة</span>')
      .replace('بتكلفة تبدأ من <span class="gold-text">43,000 ريال</span> في القاهرة', 'باقة Premium الأوروبية بسعر <span class="gold-text">43,000 ريال / 11,490 دولار</span> في القاهرة')
      .replace('على بعد ساعتين فقط من الرياض', 'من الرياض والدمام نحو 2.5–3 ساعات، ومن جدة نحو ساعتين، ومن الإمارات نحو 3.5 ساعات')
      .replace(/زراعة أسنان سويسرية في القاهرة لمرضى الخليج\. الفك الكامل من 16,800 ريال بدلاً من 190,000 في الرياض\. وفر 65% \+ ضمان مدى الحياة \+ كونسيرج VIP\./g, 'خيارات زراعة الأسنان في القاهرة لمرضى الخليج: Essential الكورية من 16,800 ريال، وPremium الأوروبية للفكين 43,000 ريال / 11,490 دولار، وخيارات Signature السويسرية والأمريكية.')
      .replace('ساعتان فقط تفصلك', 'ساعات قليلة تفصلك')
      .replace('✈ ساعتان فقط', '✈ ساعات قليلة')
      .replace('ساعتين إلى 3 ساعات فقط', 'الرياض والدمام 2.5–3 ساعات، جدة نحو ساعتين، والإمارات نحو 3.5 ساعات')
      .replace('ترميم الفكين بالكامل — زرعات سويسرية/ألمانية، جسور زيركونيا، وخدمة كونسيرج فندقية متكاملة تريحك من أول يوم.', 'باقة Premium الأوروبية (Bego / Camlog / Anthogyr) للفكين؛ الفندق والتنقلات إضافات اختيارية تُسعّر بشكل منفصل.')
      .replace('يمتلك خبرة إكلينيكية عميقة في زراعة الأسنان', 'طبيب أسنان مرخص (BDS) ومؤسس ومنسق إكلينيكي، يراجع الحالات وينسق الخطط مع جراحي زراعة وأخصائيي تركيبات مرخصين')
      .replace('من أكثر من 10 سنوات خبرة وسجل حافل بآلاف الحالات الناجحة', 'يعمل ضمن فريق جراحي شريك بخبرة تتجاوز 10 سنوات');
  }
  if (relative === 'packages/index.html') {
    html = html.replace('Osstem Korean · Pan X-ray · Local anesthesia · 5-year written warranty · Full protocol', 'Osstem / Dentium (Korean) · CBCT 3D imaging on every case · Local anesthesia · 1-year clinical + manufacturer warranty · Full protocol')
      .replace('$8,900', 'From $1,800–$2,900')
      .replace('1-year implant warranty', '1-year clinical + manufacturer warranty');
  }
  if (relative === 'ar/packages/index.html') {
    html = html.replace(/1 دولار = 3\.75 ريال/g, '1 USD = 3.76 SAR')
      .replace(/دون أي مليم إضافي خفي/g, 'دون أي رسوم خفية')
      .replace('زرعات <span dir="ltr" class="inline-block">Osstem</span> كورية · أشعة بانوراما · تخدير موضعي · ضمان كتابي 5 سنوات', 'زرعات <span dir="ltr" class="inline-block">Osstem / Dentium</span> كورية · تصوير CBCT ثلاثي الأبعاد لكل حالة · تخدير موضعي · ضمان سريري ومصنعي لمدة سنة')
      .replace('33,400 <span class="text-base font-sans font-normal text-nile-muted">ريال</span>', 'من 6,770 إلى 10,900 <span class="text-base font-sans font-normal text-nile-muted">ريال تقريباً</span>')
      .replace(/33,400 ريال/g, 'من 6,770 إلى 10,900 ريال تقريباً');
  }
  if (relative === 'science/index.html') {
    html = html.replace('<strong>$1,900 — once</strong>, with a documented warranty', '<strong>Quoted by tier after clinical review</strong>, with a documented warranty');
  }
  if (relative === 'journey/index.html') {
    html = html.replace(/(<td class="td-label">[\s\S]*?Straumann[\s\S]*?<\/td>\s*<td class="td-center">Switzerland<\/td>\s*<td class="td-green td-center">)99\.2%(<\/td>)/, '$198.0% (10-year implant survival)$2')
      .replace('<td class="td-green td-center">98.8%</td>', '<td class="td-green td-center">~95%–98.8% (implant vs prosthetic endpoints)</td>')
      .replace('<td class="td-center">97.5%</td>', '<td class="td-center">94.8% (10-year) / 98.3% (5-year)</td>')
      .replace('Deposit fully refundable until 30 days before arrival', CONFIG.refund.en);
  }
  if (relative === 'ar/journey/index.html') {
    html = html.replace('العربون مسترد بالكامل 100% حتى 30 يوماً قبل موعد الوصول', CONFIG.refund.ar)
      .replace(/أقل من 7\.5%/g, 'أقل من 7%')
      .replace(/7\.5%/g, '7%')
      .replace('رحلة طيران مباشرة من الرياض أو جدة أو دبي تستغرق ساعتين إلى 3 ساعات فقط', 'رحلة الطيران من الرياض والدمام نحو 2.5–3 ساعات، ومن جدة نحو ساعتين، ومن الإمارات نحو 3.5 ساعات');
  }
  if (relative === 'faq/index.html') {
    html = html.replace(/<p class="mb-3">Every package includes <strong>4★ accommodation<\/strong>[\s\S]*?<\/p>/, '<p class="mb-3">Packages are clinical-only. Hotel + transfers are optional add-ons: 3★, 10 nights = $700 / 2,600 SAR; 4★ = $1,200 / 4,500 SAR; 5★ = $2,500; 5★ Suite = $4,500.</p>')
      .replace('Oral sedatives (like Valium or Halcion) are taken', 'A clinician-prescribed oral sedative is taken')
      .replace(/<p class="mb-2"><strong>100% Refund:<\/strong>[\s\S]*?<\/p>\s*<p class="mb-2"><strong>90% Refund:<\/strong>[\s\S]*?<\/p>/i, `<p class="mb-2">${CONFIG.refund.en}</p>`)
      .replace('approximately 9.6% of implants.', 'approximately 9.6% in the included meta-analysis baseline; estimates vary by case definition, follow-up, and patient population.')
      .replace('Fixture only: from $600 — complete implant + crown: from $900.', 'Fixture Only: from $600 — Complete (Fixture + Original Abutment + Zirconia Crown): from $900.')
      .replace(/99\.2% success rate/gi, '98.0% 10-year implant survival')
      .replace('Complete package — Premium: Swiss implants', 'Signature / Top Tier: Swiss/US implants');
  }
  if (relative === 'ar/faq/index.html') {
    html = html.replace(/<p class="mb-3">تتضمن كافة باقاتنا <strong>إقامة فندقية فاخرة 4 نجوم<\/strong>[\s\S]*?<\/p>/, '<p class="mb-3">الباقات طبية فقط، والفندق والتنقلات إضافات اختيارية: 3 نجوم، 10 ليالٍ = 700 دولار / 2,600 ريال؛ 4 نجوم = 1,200 دولار / 4,500 ريال؛ 5 نجوم = 2,500 دولار؛ جناح 5 نجوم = 4,500 دولار.</p>')
      .replace(/<p class="mb-3"><strong>خيارات الترقية:<\/strong>[\s\S]*?<\/p>/, '')
      .replace(/استرداد 90%:<\/strong>\s*للإلغاء قبل موعد الوصول بـ\s*30 يوماً أو أكثر \(خصم 10% رسوم إدارية وتنظيمية فقط\)\./, 'استرداد 90%:</strong> عند الإلغاء قبل الوصول بـ30 يوماً أو أكثر (رسوم إدارية 10%)، وفق الشروط نفسها الموضحة في الخطوة الأولى من صفحة مسارك.')
      .replace(/استرداد 50%:<\/strong>\s*للإلغاء قبل موعد الوصول بـ\s*15 إلى 29 يوماً\./, 'استرداد 50%:</strong> للإلغاء قبل موعد الوصول بـ15 إلى 29 يوماً، وفق الشروط المكتوبة قبل الدفع.')
      .replace('Fixture only', 'Fixture Only')
      .replace('شترومان <span dir="ltr" class="inline-block">Straumann</span> (سويسرا) — الفئة الفاخرة (Premium)', 'شترومان <span dir="ltr" class="inline-block">Straumann</span> (سويسرا) — باقة النخبة سيجنتشر (Signature / Top Tier)')
      .replace('99.2% على مدار 10 سنوات', '98.0% بقاء للزرعة بعد 10 سنوات')
      .replace('جسم الزرعة فقط:', 'Fixture Only:')
      .replace('الزرعة الكاملة مع التاج:', 'Complete (Fixture + Original Abutment + Zirconia Crown):')
      .replace('1 USD = 3.75 SAR', '1 USD = 3.76 SAR');
  }
  if (relative === 'results/index.html' || relative === 'ar/results/index.html') html = anonymizeReviewCards(html, isArabic);

  if (!html.includes('id="nscPolicyFooter"')) html = html.replace('</footer>', `${commonPolicyFooter(isArabic)}\n</footer>`);
  return html;
}

function getIvfImageReferences() {
  const references = new Set();
  const scan = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (/^_qa-/.test(entry.name) || /^_cand-/.test(entry.name)) continue;
      const sourcePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        scan(sourcePath);
      } else if (/\.(?:html|css|js)$/i.test(entry.name)) {
        const content = fs.readFileSync(sourcePath, 'utf8');
        for (const match of content.matchAll(/\/ivf\/(assets\/images\/[^"'?#\s]+)/g)) {
          references.add(path.posix.join('ivf', match[1]));
        }
      }
    }
  };
  scan(path.join(ROOT, 'ivf'));
  return references;
}

const IVF_IMAGE_REFERENCES = getIvfImageReferences();

function listFiles(source, relative = '') {
  const entries = fs.readdirSync(source, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const sourcePath = path.join(source, entry.name);
    const relPath = path.posix.join(relative, entry.name);
    const isIvfBuildArtifact = relPath.startsWith('ivf/') && (/^_qa-/.test(entry.name) || /^_cand-/.test(entry.name));
    const isUnusedIvfImage = relPath.startsWith('ivf/assets/images/') && !entry.isDirectory() && !IVF_IMAGE_REFERENCES.has(relPath);
    if (isIvfBuildArtifact || isUnusedIvfImage) return [];
    if (entry.isDirectory()) return listFiles(sourcePath, relPath);
    return [relPath];
  });
}

function clearPreviousOutput() {
  const manifestPath = MANIFEST;
  if (!fs.existsSync(OUT)) return;
  if (!fs.existsSync(manifestPath)) {
    if (fs.readdirSync(OUT).length) throw new Error('Refusing to overwrite dist/ without a prior Nile Smile build manifest.');
    return;
  }
  const previous = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const relative of previous) {
    const target = path.resolve(OUT, relative);
    if (!target.startsWith(OUT + path.sep)) throw new Error(`Unsafe build manifest path: ${relative}`);
    if (fs.existsSync(target) && fs.statSync(target).isFile()) fs.unlinkSync(target);
  }
  fs.unlinkSync(manifestPath);
}

function copyPublicFile(relative) {
  const source = path.join(ROOT, relative);
  const target = path.join(OUT, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (path.extname(relative).toLowerCase() === '.html') {
    const sourceHtml = fs.readFileSync(source, 'utf8');
    fs.writeFileSync(target, canonicalizeHtml(relative, sourceHtml), 'utf8');
  } else {
    fs.copyFileSync(source, target);
  }
}

clearPreviousOutput();
fs.mkdirSync(OUT, { recursive: true });

const copied = [];
for (const relative of PUBLIC_PATHS) {
  const source = path.join(ROOT, relative);
  if (!fs.existsSync(source)) throw new Error(`Required public path is missing: ${relative}`);
  if (fs.statSync(source).isDirectory()) {
    for (const nested of listFiles(source, relative)) {
      copyPublicFile(nested);
      copied.push(nested);
    }
  } else {
    copyPublicFile(relative);
    copied.push(relative);
  }
}

fs.writeFileSync(MANIFEST, JSON.stringify(copied, null, 2) + '\n', 'utf8');
console.log(`Built ${copied.length} public files into dist/ for Cloudflare Pages.`);