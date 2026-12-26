/* ═══ NILE SMILE CONCIERGE — SHARED SITE JS ═══ */

/* [sharedCurrencyEngine + appleDock SSOT] */
try {
(function () {
  'use strict';

  /* ── 1. Currency engine (single source of truth) ── */
  var CURRENCY_KEY = 'nsc-currency';
  var CURRENCY_ORDER = ['USD', 'AUD', 'GBP', 'EUR', 'CAD'];
  var CURRENCY_CONFIG = {
    USD: { rate: 1,    locale: 'en-US', display: 'symbol', symbol: '$' },
    AUD: { rate: 1.52, locale: 'en-US', display: 'symbol', symbol: 'A$' },
    GBP: { rate: 0.78, locale: 'en-US', display: 'symbol', symbol: '£' },
    EUR: { rate: 0.92, locale: 'en-US', display: 'symbol', symbol: '€' },
    CAD: { rate: 1.36, locale: 'en-US', display: 'symbol', symbol: 'CA$' }
  };
  var formatterCache = {};

  function getFormatter(code) {
    if (!formatterCache[code]) {
      var cfg = CURRENCY_CONFIG[code];
      formatterCache[code] = new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: code,
        currencyDisplay: cfg.display,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      });
    }
    return formatterCache[code];
  }

  function toDisplayAmount(usd, code) {
    var cfg = CURRENCY_CONFIG[code] || CURRENCY_CONFIG.USD;
    var num = Number(usd);
    if (!isFinite(num)) return '';
    return Math.round(num * cfg.rate);
  }

  function formatMoney(usd, code) {
    if (!CURRENCY_CONFIG[code]) code = currentCurrency || 'USD';
    var num = Number(usd);
    if (!isFinite(num)) return '';
    return getFormatter(code).format(toDisplayAmount(num, code));
  }

  function formatMoneyRange(minUsd, maxUsd, code, separator) {
    return formatMoney(minUsd, code) + (separator || '–') + formatMoney(maxUsd, code);
  }

  function readStoredCurrency() {
    try {
      var saved = window.localStorage.getItem(CURRENCY_KEY);
      return CURRENCY_CONFIG[saved] ? saved : null;
    } catch (e) { return null; }
  }

  function storeCurrency(code) {
    try { window.localStorage.setItem(CURRENCY_KEY, code); } catch (e) {}
  }

  var hasCurrencyUI = !!document.querySelector('[data-price-usd], [data-price-min-usd], [data-currency-switcher]');
  var currentCurrency = (hasCurrencyUI && readStoredCurrency()) || 'USD';

  function paintPriceElement(el, code) {
    if (el.tagName === 'OPTION' && el.hasAttribute('data-price-usd')) {
      var optUsd = parseFloat(el.getAttribute('data-price-usd'));
      var optText = formatMoney(optUsd, code);
      if (el.hasAttribute('data-price-prefix')) optText = el.getAttribute('data-price-prefix') + optText;
      if (el.hasAttribute('data-price-suffix')) optText = optText + el.getAttribute('data-price-suffix');
      el.textContent = optText;
      return;
    }
    if (el.hasAttribute('data-price-min-usd') && el.hasAttribute('data-price-max-usd')) {
      var minUsd = parseFloat(el.getAttribute('data-price-min-usd'));
      var maxUsd = parseFloat(el.getAttribute('data-price-max-usd'));
      var separator = el.getAttribute('data-price-separator') || '–';
      var rText = formatMoneyRange(minUsd, maxUsd, code, separator); if (el.hasAttribute('data-price-prefix')) rText = el.getAttribute('data-price-prefix') + rText; if (el.hasAttribute('data-price-suffix')) rText = rText + el.getAttribute('data-price-suffix'); el.textContent = rText;
      return;
    }
    if (el.hasAttribute('data-price-usd')) {
      el.textContent = formatMoney(parseFloat(el.getAttribute('data-price-usd')), code);
    }
  }

  function paintPrices(code) {
    var priceNodes = document.querySelectorAll('[data-price-usd], [data-price-min-usd]');
    for (var i = 0; i < priceNodes.length; i++) paintPriceElement(priceNodes[i], code);
    var codeBadges = document.querySelectorAll('[data-price-code]');
    for (var j = 0; j < codeBadges.length; j++) codeBadges[j].textContent = code;
  }

  function syncSwitchers(code) {
    var buttons = document.querySelectorAll('.currency-switcher [data-currency]');
    for (var i = 0; i < buttons.length; i++) {
      var btn = buttons[i];
      var active = btn.getAttribute('data-currency') === code;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
    }
  }

  function applyCurrency(code, options) {
    options = options || {};
    if (!CURRENCY_CONFIG[code]) code = 'USD';
    currentCurrency = code;
    paintPrices(code);
    syncSwitchers(code);
    if (options.persist !== false) storeCurrency(code);
    if (!options.silent) {
      document.dispatchEvent(new CustomEvent('currencychange', {
        detail: { currency: code, rate: CURRENCY_CONFIG[code].rate }
      }));
    }
  }

  function renderSwitchers() {
    var mounts = document.querySelectorAll('[data-currency-switcher]');
    if (!mounts.length) return;
    var isArabic = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
    var groupLabel = isArabic ? 'اختر عملة العرض' : 'Display currency';
    var badgeLabel = isArabic ? 'الأسعار معروضة بـ' : 'Prices shown in';

    for (var i = 0; i < mounts.length; i++) {
      var mount = mounts[i];
      if (mount.querySelector('.currency-switcher')) continue;
      var wrap = document.createElement('div');
      wrap.className = 'currency-switcher-wrap';
      var group = document.createElement('div');
      group.className = 'currency-switcher';
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', groupLabel);

      CURRENCY_ORDER.forEach(function (code) {
        var cfg = CURRENCY_CONFIG[code];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'currency-btn';
        btn.setAttribute('role', 'radio');
        btn.setAttribute('data-currency', code);
        btn.setAttribute('aria-checked', code === currentCurrency ? 'true' : 'false');
        btn.tabIndex = code === currentCurrency ? 0 : -1;
        var symbol = document.createElement('span');
        symbol.className = 'currency-btn-symbol';
        symbol.setAttribute('aria-hidden', 'true');
        symbol.textContent = cfg.symbol;
        var label = document.createElement('span');
        label.className = 'currency-btn-code';
        label.textContent = code;
        btn.appendChild(symbol);
        btn.appendChild(label);
        group.appendChild(btn);
      });

      var badge = document.createElement('span');
      badge.className = 'currency-badge';
      badge.setAttribute('aria-live', 'polite');
      badge.appendChild(document.createTextNode(badgeLabel + ' '));
      var badgeCode = document.createElement('span');
      badgeCode.className = 'currency-badge-code';
      badgeCode.setAttribute('data-price-code', '');
      badgeCode.textContent = currentCurrency;
      badge.appendChild(badgeCode);

      wrap.appendChild(group);
      wrap.appendChild(badge);
      mount.replaceChildren(wrap);
    }

    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.currency-switcher [data-currency]') : null;
      if (!btn) return;
      var next = btn.getAttribute('data-currency');
      if (next && CURRENCY_CONFIG[next] && next !== currentCurrency) applyCurrency(next);
      else syncSwitchers(currentCurrency);
    });

    document.addEventListener('keydown', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.currency-switcher [data-currency]') : null;
      if (!btn) return;
      var group = btn.closest('.currency-switcher');
      if (!group) return;
      var all = Array.prototype.slice.call(group.querySelectorAll('[data-currency]'));
      var idx = all.indexOf(btn);
      var nextIdx = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % all.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + all.length) % all.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = all.length - 1;
      if (nextIdx === null) return;
      e.preventDefault();
      var nextBtn = all[nextIdx];
      nextBtn.focus();
      var nextCode = nextBtn.getAttribute('data-currency');
      if (nextCode && nextCode !== currentCurrency) applyCurrency(nextCode);
    });
  }

  window.NSC = window.NSC || {};
  window.NSC.formatMoney = formatMoney;
  window.NSC.currency = {
    get: function () { return currentCurrency; },
    set: function (code) { applyCurrency(code); },
    format: formatMoney,
    formatRange: formatMoneyRange,
    refresh: function () { paintPrices(currentCurrency); syncSwitchers(currentCurrency); }
  };

  /* ── 2. Mobile dock renderer (SSOT for all routes & languages) ── */
  var DOCK_ARIA = {
    en: 'Quick navigation',
    ar: 'التنقل السريع'
  };
  var DOCK_LABELS = {
    en: { home: 'Home', packages: 'Packages', journey: 'Journey', results: 'Results', faq: 'FAQ', whatsapp: 'Chat on WhatsApp' },
    ar: { home: 'الرئيسية', packages: 'الباقات', journey: 'الرحلة', results: 'النتائج', faq: 'الأسئلة', whatsapp: 'تواصل عبر واتساب' }
  };
  var DOCK_ICONS = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    packages: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    journey: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3"/>',
    results: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    faq: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    whatsapp: '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.82 9.82 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>'
  };

  function normalizeRoute(pathname) {
    var p = String(pathname || '/').replace(/\/index\.html?$/i, '/');
    p = p.replace(/^\/ar(?=\/|$)/i, '') || '/';
    if (p.charAt(0) !== '/') p = '/' + p;
    return p.replace(/\/+$/, '') || '/';
  }

  function renderDock() {
    var dock = document.getElementById('appleDock');
    if (!dock || dock.getAttribute('data-nsc-dock-ready') === 'true') return;
    var isArabic = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0 ||
      document.documentElement.getAttribute('dir') === 'rtl';
    var lang = isArabic ? 'ar' : 'en';
    var labels = DOCK_LABELS[lang];
    var prefix = isArabic ? '/ar' : '';
    var route = normalizeRoute(window.location.pathname);
    var items = [
      { label: labels.home, href: prefix + '/', route: '/', icon: 'home' },
      { label: labels.packages, href: prefix + '/packages/', route: '/packages', icon: 'packages' },
      { label: labels.journey, href: prefix + '/journey/', route: '/journey', icon: 'journey' },
      { label: labels.results, href: prefix + '/results/', route: '/results', icon: 'results' },
      { label: labels.faq, href: prefix + '/faq/', route: '/faq', icon: 'faq' }
    ];

    dock.setAttribute('aria-label', DOCK_ARIA[lang]);
    dock.replaceChildren();

    items.forEach(function (item) {
      var link = document.createElement('a');
      link.href = item.href;
      link.className = 'dock-item';
      link.setAttribute('data-route', item.route);
      if (route === item.route) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
      var iconWrap = document.createElement('span');
      iconWrap.className = 'dock-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.innerHTML = '<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + DOCK_ICONS[item.icon] + '</svg>';
      var label = document.createElement('span');
      label.className = 'dock-label';
      label.textContent = item.label;
      link.appendChild(iconWrap);
      link.appendChild(label);
      dock.appendChild(link);
    });

    var wa = document.createElement('a');
    wa.href = 'https://wa.me/201503308333';
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.className = 'dock-item wa-btn';
    wa.setAttribute('aria-label', labels.whatsapp);
    wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + DOCK_ICONS.whatsapp + '</svg>';
    dock.appendChild(wa);
    dock.setAttribute('data-nsc-dock-ready', 'true');
  }

  /* ── 3. Boot ── */
  renderDock();
  renderSwitchers();
  if (hasCurrencyUI) applyCurrency(currentCurrency, { silent: true, persist: false });
})();
} catch (e) { console.warn('[NSC:sharedEngine]', e); }

/* [inline] */
try {
(function(){
  const co = document.getElementById('estCountry');
  const tr = document.getElementById('estTreatment');
  const ad = document.getElementById('estAddon');
  const ho = document.getElementById('estHotel');
  const out = document.getElementById('estPrice');
  const brk = document.getElementById('estBreakdown');
  if(!co || !tr || !ad || !out) return;

  function fmt(n){
    if (window.NSC && window.NSC.formatMoney) return window.NSC.formatMoney(n);
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function update(){
    const c = parseFloat(co.value) || 0;
    const tRaw = tr.value;
    const a = parseFloat(ad.value) || 0;
    const h = ho ? (parseFloat(ho.value) || 0) : 0;

    const parts = tRaw === '0|0' ? [0,0] : tRaw.split('|').map(Number);
    const t = parts[0];
    const visits = parts[1] || 0;

    if(t === 0){
      out.textContent = '—';
      if(brk) brk.replaceChildren();
      return;
    }

    const flightCost = c * (visits || 1);
    const base = t + a + h + flightCost;
    const low  = Math.round(base * 0.9);
    const high = Math.round(base * 1.15);

    out.textContent = fmt(low) + ' – ' + fmt(high);

    if(brk){
      const rows = ['Treatment (clinical only): ' + fmt(t)];
      if(h > 0) rows.push('Hotel (10 nights): ' + fmt(h));
      if(a > 0) rows.push('Concierge add-on: ' + fmt(a));
      if(flightCost > 0) rows.push('Flights: ' + fmt(flightCost) + ' (' + (visits||1) + ' visit' + (visits>1?'s':'') + ')');
      brk.replaceChildren();
      rows.forEach(function(text){
        const row = document.createElement('div');
        row.textContent = text;
        brk.appendChild(row);
      });
    }
  }

  co.addEventListener('change', update);
  tr.addEventListener('change', update);
  ad.addEventListener('change', update);
  if(ho) ho.addEventListener('change', update);
  document.addEventListener('currencychange', update);
  document.addEventListener('DOMContentLoaded', update);
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
(function(){
  var data = {
    single:     { AU:5500,  US:5500,  CA:4800,  UK:3500, NZ:5200, Nile:899 },
    overdenture:{ AU:9500,  US:10000, CA:8500,  UK:7500, NZ:9500, Nile:4490 },
    allon4:     { AU:22000, US:25000, CA:19000, UK:16000, NZ:22000, Nile:6490 },
    allon6:     { AU:28000, US:32000, CA:25000, UK:20000, NZ:28000, Nile:8490 },
    fullmouth:  { AU:50000, US:55000, CA:42000, UK:38000, NZ:48000, Nile:11490 },
    zygomatic:  { AU:45000, US:50000, CA:42000, UK:38000, NZ:45000, Nile:19900 }
  };

  var co = document.getElementById('savCountry');
  var tr = document.getElementById('savTreatment');
  var ho = document.getElementById('savHotel');
  var outHome = document.getElementById('savHome');
  var outNile = document.getElementById('savNile');
  var outDiff = document.getElementById('savDiff');
  var outPct = document.getElementById('savPct');
  if(!co || !tr || !outHome) return;

  function fmt(n){
    if (window.NSC && window.NSC.formatMoney) return window.NSC.formatMoney(n);
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function update(){
    var c = co.value, t = tr.value;
    var hotelCost = ho ? (parseFloat(ho.value) || 0) : 0;
    var homePrice = data[t][c];
    var nilePrice = data[t].Nile + hotelCost;
    var savings = homePrice - nilePrice;
    var pct = Math.round((savings / homePrice) * 100);

    outHome.textContent = fmt(homePrice);
    outNile.textContent = fmt(nilePrice) + (hotelCost > 0 ? ' (incl. hotel)' : '');
    outDiff.textContent = fmt(savings);
    outPct.textContent = 'You save ' + pct + '% — that\'s real money back in your pocket.';
  }

  co.addEventListener('change', update);
  tr.addEventListener('change', update);
  if(ho) ho.addEventListener('change', update);
  document.addEventListener('currencychange', update);
  update();
  document.addEventListener('DOMContentLoaded', update);
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
(function(){
  const tabs = document.querySelectorAll('.tab-guarantees');
  const contents = document.querySelectorAll('.tab-content-guarantees');
  tabs.forEach(btn => {
    btn.addEventListener('click', () => {
      tabs.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      contents.forEach(c => c.classList.add('hidden'));
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const target = document.getElementById('tab-' + btn.dataset.tab);
      if(target) target.classList.remove('hidden');
    });
    // كيبورد
    btn.addEventListener('keydown', (e) => {
      if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){
        const arr = Array.from(tabs);
        const i = arr.indexOf(btn);
        const next = e.key === 'ArrowRight'
          ? arr[(i + 1) % arr.length]
          : arr[(i - 1 + arr.length) % arr.length];
        next.focus();
      }
    });
  });
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [multiStepFormScript] */
try {
(function(){
  var form = document.getElementById('leadForm');
  if(!form) return;
  var steps = form.querySelectorAll('.form-step');
  var dots = form.querySelectorAll('.form-step-dot');
  var current = 1;

  function showStep(n){
    current = n;
    steps.forEach(function(s){ s.style.display = 'none'; });
    var target = form.querySelector('.form-step[data-step="' + n + '"]');
    if(target){ target.style.display = 'block'; }
    dots.forEach(function(d, i){
      d.classList.remove('active','completed');
      if(i + 1 === n) d.classList.add('active');
      if(i + 1 < n) d.classList.add('completed');
    });
  }

  /* ── Strict step validation (Item 5) ── */
  var IS_AR = (document.documentElement.getAttribute('lang') || '').indexOf('ar') === 0
    || document.documentElement.getAttribute('dir') === 'rtl';
  var MSG = IS_AR ? {
    country: 'الرجاء اختيار الدولة.',
    treatment: 'الرجاء اختيار نوع العلاج.',
    name: 'الرجاء إدخال الاسم الكامل (كلمتان على الأقل).',
    email: 'الرجاء إدخال بريد إلكتروني صحيح.',
    phone: 'الرجاء إدخال رقم هاتف صحيح وفق رمز الدولة المحدد.'
  } : {
    country: 'Please select your country.',
    treatment: 'Please select a treatment.',
    name: 'Please enter your full name (at least two words).',
    email: 'Please enter a valid email address.',
    phone: 'Please enter a valid phone number for the selected country code.'
  };
  var PHONE_LEN = { '+966':[9,9], '+971':[9,9], '+965':[8,8], '+974':[8,8], '+973':[8,8], '+968':[8,8], '+20':[10,11] };
  var CODE_BY_COUNTRY = { SA:'+966', AE:'+971', KW:'+965', QA:'+974', BH:'+973', OM:'+968', UK:'+44', US:'+1', CA:'+1', AU:'+61' };

  function clearError(field){
    field.removeAttribute('aria-invalid');
    var id = field.getAttribute('aria-describedby');
    var box = id ? document.getElementById(id) : null;
    if(box && box.classList.contains('field-error')){ box.textContent = ''; box.hidden = true; }
  }
  function setError(field, msg){
    if(!msg){ clearError(field); return; }
    field.setAttribute('aria-invalid', 'true');
    var id = field.getAttribute('aria-describedby');
    var box = id ? document.getElementById(id) : null;
    if(!box){
      box = document.createElement('p');
      box.className = 'field-error';
      box.id = (field.id || 'field') + 'Err';
      field.setAttribute('aria-describedby', box.id);
      field.insertAdjacentElement('afterend', box);
    }
    box.textContent = msg; box.hidden = false;
  }
  function phoneOk(code, value){
    var d = String(value || '').replace(/\D/g, '');
    if(!d) return false;
    var r = PHONE_LEN[code];
    if(r) return d.length >= r[0] && d.length <= r[1];
    return d.length >= 7 && d.length <= 15;
  }
  function validateStep(stepEl){
    var bad = [];
    if(!stepEl) return bad;
    var country = stepEl.querySelector('#formCountry');
    var treatment = stepEl.querySelector('#formTreatment');
    var name = stepEl.querySelector('#formName');
    var email = stepEl.querySelector('#formEmail');
    var phone = stepEl.querySelector('#formPhone');
    var codeSel = stepEl.querySelector('#formPhoneCode');
    if(country){ if(!country.value){ setError(country, MSG.country); bad.push(country); } else clearError(country); }
    if(treatment){ if(!treatment.value){ setError(treatment, MSG.treatment); bad.push(treatment); } else clearError(treatment); }
    if(name){
      var nv = name.value.trim();
      var words = nv.split(/\s+/).filter(Boolean);
      var okName = nv.length >= 4 && words.length >= 2 && !/^\d+$/.test(nv.replace(/\s+/g, ''));
      if(!okName){ setError(name, MSG.name); bad.push(name); } else clearError(name);
    }
    if(email){ if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())){ setError(email, MSG.email); bad.push(email); } else clearError(email); }
    if(phone){
      var code = codeSel ? codeSel.value : '+20';
      if(!phoneOk(code, phone.value)){ setError(phone, MSG.phone); bad.push(phone); } else clearError(phone);
    }
    return bad;
  }

  // Live-clear inline errors as the user types
  form.addEventListener('input', function(e){ if(e.target && e.target.id) clearError(e.target); });
  form.addEventListener('change', function(e){ if(e.target && e.target.id) clearError(e.target); });

  // Auto-sync country code with Step 1 country
  (function(){
    var countrySel = document.getElementById('formCountry');
    var codeSel = document.getElementById('formPhoneCode');
    if(!countrySel || !codeSel) return;
    countrySel.addEventListener('change', function(){
      var c = CODE_BY_COUNTRY[countrySel.value];
      if(!c) return;
      for(var i = 0; i < codeSel.options.length; i++){
        if(codeSel.options[i].value === c){ codeSel.selectedIndex = i; break; }
      }
    });
  })();

  form.querySelectorAll('.form-next').forEach(function(btn){
    btn.addEventListener('click', function(){
      var step = form.querySelector('.form-step[data-step="' + current + '"]');
      var bad = validateStep(step);
      if(bad.length){ bad[0].focus(); return; }
      if(current < 3) showStep(current + 1);
    });
  });

  form.querySelectorAll('.form-prev').forEach(function(btn){
    btn.addEventListener('click', function(){
      if(current > 1) showStep(current - 1);
    });
  });

  // Real X-ray / CBCT upload (activates when data-worker-url is set on Step 3; falls back smoothly to WhatsApp)
  var isAr = (document.documentElement.getAttribute('dir') === 'rtl') || (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
  var step3El = form.querySelector('.form-step[data-step="3"]');
  var workerUrl = step3El ? (step3El.getAttribute('data-worker-url') || '').trim().replace(/\/+$/, '') : '';
  var turnstileSiteKey = step3El ? (step3El.getAttribute('data-turnstile-sitekey') || '').trim() : '';
  var dropzone = document.getElementById('xrayDropzone');
  var fileInput = document.getElementById('formXrayFiles');
  var fileListEl = document.getElementById('xrayFileList');
  var statusEl = document.getElementById('xrayStatus');
  var turnstileMount = document.getElementById('turnstileMount');
  var selectedFiles = [];
  var turnstileToken = '';
  var turnstileWidgetId = null;
  var turnstileLoading = false;

  var MAX_FILES = 3;
  var MAX_SINGLE_BYTES = 20 * 1024 * 1024;
  var MAX_TOTAL_BYTES = 25 * 1024 * 1024;
  var ALLOWED_EXT = /\.(jpe?g|png|webp|pdf|dcm|zip)$/i;

  function setStatus(text, isErr){
    if(!statusEl) return;
    if(!text){ statusEl.hidden = true; statusEl.textContent = ''; statusEl.classList.remove('is-error'); return; }
    statusEl.hidden = false;
    statusEl.textContent = text;
    statusEl.classList.toggle('is-error', !!isErr);
  }

  function formatBytes(n){
    if(n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function renderFiles(){
    if(!fileListEl) return;
    fileListEl.innerHTML = '';
    if(!selectedFiles.length){ fileListEl.hidden = true; return; }
    fileListEl.hidden = false;
    selectedFiles.forEach(function(f, idx){
      var li = document.createElement('li');
      li.className = 'xray-file-item';
      var meta = document.createElement('span');
      meta.className = 'xray-file-meta';
      meta.textContent = f.name;
      var sz = document.createElement('span');
      sz.className = 'xray-file-size';
      sz.textContent = '(' + formatBytes(f.size) + ')';
      meta.appendChild(sz);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'xray-file-remove';
      rm.setAttribute('aria-label', isAr ? 'حذف الملف' : 'Remove file');
      rm.textContent = '×';
      rm.addEventListener('click', function(){
        selectedFiles.splice(idx, 1);
        renderFiles();
        setStatus('');
      });
      li.appendChild(meta);
      li.appendChild(rm);
      fileListEl.appendChild(li);
    });
  }

  function addFiles(fileList){
    var incoming = Array.prototype.slice.call(fileList || []);
    if(!incoming.length) return;
    setStatus('');
    for(var i = 0; i < incoming.length; i++){
      var f = incoming[i];
      if(selectedFiles.length >= MAX_FILES){
        setStatus(isAr ? 'الحد الأقصى 3 ملفات في كل طلب.' : 'Maximum 3 files per submission.', true);
        break;
      }
      if(!ALLOWED_EXT.test(f.name || '')){
        setStatus(isAr ? 'صيغة غير مدعومة. المسموح: JPG, PNG, WEBP, PDF, DCM, ZIP.' : 'Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, DCM, ZIP.', true);
        continue;
      }
      if(f.size > MAX_SINGLE_BYTES){
        setStatus(isAr ? 'حجم كل ملف يجب ألا يتجاوز 20 ميجابايت — يمكنك إرسال الملفات الأكبر عبر واتساب.' : 'Each file must be 20 MB or smaller — please share larger CBCT files via WhatsApp.', true);
        continue;
      }
      var currentTotal = selectedFiles.reduce(function(acc, it){ return acc + it.size; }, 0);
      if(currentTotal + f.size > MAX_TOTAL_BYTES){
        setStatus(isAr ? 'إجمالي حجم الملفات يجب ألا يتجاوز 25 ميجابايت.' : 'Combined file size must be 25 MB or smaller.', true);
        continue;
      }
      selectedFiles.push(f);
    }
    renderFiles();
  }

  if(dropzone && fileInput){
    dropzone.addEventListener('click', function(){ fileInput.click(); });
    dropzone.addEventListener('keydown', function(e){
      if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', function(){ addFiles(fileInput.files); fileInput.value = ''; });
    ['dragenter', 'dragover'].forEach(function(ev){
      dropzone.addEventListener(ev, function(e){ e.preventDefault(); dropzone.classList.add('is-dragover'); });
    });
    ['dragleave', 'drop'].forEach(function(ev){
      dropzone.addEventListener(ev, function(e){ e.preventDefault(); dropzone.classList.remove('is-dragover'); });
    });
    dropzone.addEventListener('drop', function(e){
      if(e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
    });
  }

  function mountTurnstileIfReady(){
    if(!workerUrl || !turnstileSiteKey || !turnstileMount) return;
    if(turnstileWidgetId !== null) return;
    turnstileMount.hidden = false;
    var renderWidget = function(){
      if(!window.turnstile || turnstileWidgetId !== null) return;
      turnstileWidgetId = window.turnstile.render(turnstileMount, {
        sitekey: turnstileSiteKey,
        theme: 'dark',
        callback: function(token){ turnstileToken = token || ''; setStatus(''); },
        'expired-callback': function(){ turnstileToken = ''; },
        'error-callback': function(){ turnstileToken = ''; }
      });
    };
    if(window.turnstile){ renderWidget(); return; }
    if(turnstileLoading) return;
    turnstileLoading = true;
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.defer = true;
    s.onload = renderWidget;
    s.onerror = function(){ turnstileLoading = false; };
    document.head.appendChild(s);
  }

  if(step3El && typeof MutationObserver !== 'undefined'){
    var obs = new MutationObserver(function(){
      if(step3El.style.display !== 'none') mountTurnstileIfReady();
    });
    obs.observe(step3El, { attributes: true, attributeFilter: ['style', 'class'] });
  }

  // Submit
  form.addEventListener('submit', async function(e){
    e.preventDefault();
    if(form.dataset.submitting === '1') return;
    form.dataset.submitting = '1';
    setStatus('');

    var submitBtn = form.querySelector('button[type="submit"]');
    var originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
    var resetBtn = function(){
      form.dataset.submitting = '';
      if(submitBtn){ submitBtn.disabled = false; submitBtn.innerHTML = originalBtnHTML; }
      form.classList.remove('form-loading');
    };

    if(submitBtn){
      submitBtn.disabled = true;
      submitBtn.innerHTML = selectedFiles.length && workerUrl
        ? (isAr ? '⏳ جارٍ رفع الأشعة…' : '⏳ Uploading scan…')
        : (isAr ? '⏳ جارٍ الإرسال…' : '⏳ Sending…');
    }
    form.classList.add('form-loading');

    var country = (document.getElementById('formCountry')||{}).value || '';
    var treatment = (document.getElementById('formTreatment')||{}).value || '';
    var name = ((document.getElementById('formName')||{}).value || '').trim();
    var email = ((document.getElementById('formEmail')||{}).value || '').trim();
    var phoneCode = (document.getElementById('formPhoneCode')||{}).value || '';
    var phoneRaw = ((document.getElementById('formPhone')||{}).value || '').trim();
    var phone = (phoneCode ? phoneCode + ' ' : '') + phoneRaw;

    if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      setStatus(isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.', true);
      resetBtn();
      return;
    }

    var caseRef = '';
    var uploadedCount = 0;

    if(workerUrl){
      if(turnstileSiteKey && !turnstileToken){
        setStatus(isAr ? 'يرجى إتمام التحقق الأمني أولاً.' : 'Please complete the security check before submitting.', true);
        mountTurnstileIfReady();
        resetBtn();
        return;
      }
      try {
        var fd = new FormData();
        fd.append('name', name);
        fd.append('email', email);
        fd.append('phone', phone);
        fd.append('country', country);
        fd.append('treatment', treatment);
        fd.append('lang', isAr ? 'ar' : 'en');
        if(turnstileToken) fd.append('cf-turnstile-response', turnstileToken);
        selectedFiles.forEach(function(f){ fd.append('files', f, f.name); });

        var resp = await fetch(workerUrl + '/api/case-upload', { method: 'POST', body: fd });
        var data = await resp.json().catch(function(){ return {}; });
        if(!resp.ok || !data.ok){
          if(window.turnstile && turnstileWidgetId !== null){
            window.turnstile.reset(turnstileWidgetId);
            turnstileToken = '';
          }
          setStatus(data.error || (isAr ? 'تعذّر رفع الملفات الآن — يمكنك إرسالها عبر واتساب.' : 'Upload failed — please try again or send via WhatsApp.'), true);
          resetBtn();
          return;
        }
        caseRef = data.caseRef || '';
        uploadedCount = data.filesReceived || 0;
      } catch(err){
        if(window.turnstile && turnstileWidgetId !== null){
          window.turnstile.reset(turnstileWidgetId);
          turnstileToken = '';
        }
        setStatus(isAr ? 'تعذّر الاتصال بخادم الرفع — يمكنك الإرسال عبر واتساب مباشرة.' : 'Could not reach upload server — please try again or send via WhatsApp.', true);
        resetBtn();
        return;
      }
    }

    var msgLines = [
      isAr ? 'مرحباً نايل سمايل، أرغب في تقييم مجاني لحالتي.' : 'Hi Nile Smile, I would like a free X-ray review.',
      ''
    ];
    if(caseRef) msgLines.push('Case Ref: ' + caseRef);
    msgLines.push('Name: ' + name);
    msgLines.push('Country: ' + country);
    msgLines.push('Treatment: ' + treatment);
    msgLines.push('Email: ' + email);
    msgLines.push('Phone: ' + phone);
    if(uploadedCount > 0){
      msgLines.push('Files uploaded securely: ' + uploadedCount);
    } else if(selectedFiles.length > 0 && !workerUrl){
      msgLines.push('Note: I have ' + selectedFiles.length + ' X-ray/CBCT file(s) ready to attach here.');
    }
    var msg = msgLines.join('\n');

    try {
      var leads = JSON.parse(localStorage.getItem('nile_leads') || '[]');
      var THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
      leads = leads.filter(function(l){ return Date.now() - l.timestamp < THIRTY_DAYS; });
      leads.push({ name:name, email:email, phone:phone, country:country, treatment:treatment, caseRef:caseRef, filesCount:uploadedCount, timestamp: Date.now(), source:'consult_form_v3' });
      localStorage.setItem('nile_leads', JSON.stringify(leads));
    } catch(err) {}

    var wa = document.createElement('a');
    wa.href = 'https://wa.me/201503308333?text=' + encodeURIComponent(msg);
    wa.target = '_blank'; wa.rel = 'noopener'; wa.style.display = 'none';
    document.body.appendChild(wa); wa.click();
    setTimeout(function(){ document.body.removeChild(wa); }, 100);

    if(typeof gtag === 'function'){
      gtag('event', 'lead_form_submit_v3', { country: country, treatment: treatment, files_uploaded: uploadedCount });
    }

    form.classList.remove('form-loading');
    var successTpl = document.getElementById('formSuccessTemplate');
    if(successTpl){
      form.replaceChildren(successTpl.content.cloneNode(true));
      if(caseRef){
        var badge = document.createElement('div');
        badge.className = 'xray-ref-badge';
        badge.textContent = (isAr ? 'رقم ملف الحالة: ' : 'Case Ref: ') + caseRef;
        form.appendChild(badge);
      }
    }
  });
})();
} catch (e) { console.warn('[NSC:multiStepFormScript]', e); }

/* [inline] */
try {
(function(){
  'use strict';

  /* ═════════ 3. HEADER: SMOOTH SHRINK ONLY (NO HIDE) ═════════ */
  const header = document.getElementById('header');
  let navTick = false;
  function updateHeader(){
    if(navTick) return;
    navTick = true;
    requestAnimationFrame(()=>{
      const y = window.scrollY;
      // بس بنضيف/نشيل كلاس scrolled — الهيدر ثابت
      if(y > 60) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
      navTick = false;
    });
  }

  window.addEventListener('scroll', ()=>{
    updateHeader();
    if (typeof updateActiveChip === 'function') updateActiveChip();
  }, {passive:true});

  /* ═════════ 5. MOBILE MENU ═════════ */
  const menuBtn = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  if(menuBtn && mobileMenu){
    menuBtn.addEventListener('click', ()=>{
      const open = mobileMenu.classList.toggle('open');
      menuBtn.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mobileMenu.querySelectorAll('a').forEach(a=>{
      a.addEventListener('click', ()=>{
        mobileMenu.classList.remove('open');
        menuBtn.classList.remove('open');
        menuBtn.setAttribute('aria-expanded','false');
      });
    });
  }

 /* ═════════ 6. MOTION PREFERENCE (Native smooth scroll active) ═════════ */
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═════════ 8. HERO PARALLAX (subtle) ═════════ */
  const heroImg = document.getElementById('heroImg');
  if(heroImg && !heroImg.closest('.dental-home-hero') && !prefersReduced && window.innerWidth > 768){
    let heroTick = false;
    window.addEventListener('scroll', ()=>{
      if(heroTick) return;
      heroTick = true;
      requestAnimationFrame(()=>{
        const y = window.scrollY;
        if(y < window.innerHeight){
          heroImg.style.transform = 'translateY(' + (y * 0.22) + 'px) scale(1.04)';
        }
        heroTick = false;
      });
    }, {passive:true});
  }

  /* ═════════ 9. MAGNETIC BUTTONS ═════════ */
  /* Magnetic buttons disabled for performance */

  /* ═════════ 10. MODALS ═════════ */
  let lastFocused = null;
  window.openModal = function(id){
    const m = document.getElementById(id);
    if(!m) return;
    lastFocused = document.activeElement;
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
    const focusables = m.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusables.length) setTimeout(() => focusables[0].focus(), 60);
  };
  window.closeModal = function(id){
    const m = document.getElementById(id);
    if(!m) return;
    m.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  // Focus trap — يمنع الـTab يخرج من الـmodal المفتوح
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const open = document.querySelector('.modal.open, .search-modal.open, .gallery-lightbox.open, .exit-popup.open');
    if (!open) return;
    const focusables = Array.from(open.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(el => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  document.querySelectorAll('.modal').forEach(m=>{
    m.addEventListener('click', e=>{ if(e.target === m) window.closeModal(m.id); });
  });
  document.addEventListener('keydown', e=>{
    if(e.key === 'Escape'){
      document.querySelectorAll('.modal.open').forEach(m=>window.closeModal(m.id));
    }
  });

  /* ═════════ 12. AUTO-ENHANCE ═════════ */
  document.querySelectorAll('.logo-wrap').forEach(wrap => {
    if (!wrap.querySelector('.signature-line')) {
      const line = document.createElement('span');
      line.className = 'signature-line';
      line.setAttribute('aria-hidden','true');
      wrap.appendChild(line);
    }
  });
 document.querySelectorAll('.btn-gold').forEach(btn => {
    const text = (btn.textContent || '').toLowerCase().trim();

    // كل الأزرار الذهبية تاخد shine-auto
    btn.classList.add('shine-auto');

    // الأزرار الرئيسية تاخد breathe كمان
    if (text.includes('consultation') ||
        text.includes('book free')) {
      btn.classList.add('breathe');
    }
  });
   document.querySelectorAll('section h2, footer h2').forEach(h2 => {
    const section = h2.closest('section, footer');
    if (!section) return;

    // لو القسم داكن → جراديينت ذهبي
    const isDark = section.classList.contains('bg-nile-blue') ||
                   section.classList.contains('bg-nile-blue-dark') ||
                   section.id === 'science' ||
                   section.id === 'consult' ||
                   section.tagName === 'FOOTER';

    h2.classList.add(isDark ? 'gold-grad' : 'section-heading');
  });

  /* ═════════ 13. COOKIE BANNER ═════════ */
  if (!localStorage.getItem('cookiesAccepted')) {
    setTimeout(() => {
      const banner = document.getElementById('cookieBanner');
      if (banner) {
        banner.classList.remove('hidden');
        document.body.classList.add('has-cookie-banner');
      }
    }, 2500);
  }
  // إضافة class للـ sticky-mobile (يتحدّث مع الـ resize)
  function syncStickyMobileClass(){
    document.body.classList.toggle('has-sticky-mobile', window.innerWidth < 768);
  }
  syncStickyMobileClass();
  window.addEventListener('resize', syncStickyMobileClass, {passive:true});

  /* ═════════ 16. SCROLL BUTTON FEEDBACK ═════════ */
  document.querySelectorAll('a[href^="#"]:not(#appleDock a)').forEach(btn => {
    btn.addEventListener('click', function() {
      // تأثير بصري عند الضغط
      this.style.transform = 'scale(0.96)';
      setTimeout(() => {
        this.style.transform = '';
      }, 180);
    });
  });
    /* ═════════ 15. QUICK BAR — DISABLED (no .quick-chip elements exist) ═════════ */
  // Quick bar HTML was removed. To re-enable, add .quick-chip elements
  // with data-section attributes inside a .quick-bar container.

  /* ═════════ 17. ANIMATED COUNTERS — MOVED TO CSS ═════════
     Counters now use @property + animation-timeline: view() (pure CSS).
     This JS block was removed to reduce main-thread work. */

  /* ═════════ 18. GA4 SCROLL DEPTH TRACKING ═════════ */
  const depthMarks = [25, 50, 75, 90];
  const depthFired = new Set();
  let depthTick = false;
  window.addEventListener('scroll', () => {
    if (depthTick) return;
    depthTick = true;
    requestAnimationFrame(() => {
      if (typeof gtag !== 'function') { depthTick = false; return; }
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? (window.scrollY / h) * 100 : 0;
      depthMarks.forEach(mark => {
        if (pct >= mark && !depthFired.has(mark)) {
          depthFired.add(mark);
          gtag('event', 'scroll_depth', {
            depth: mark,
            page_location: window.location.href,
            page_title: document.title
          });
        }
      });
      depthTick = false;
    });
  }, { passive: true });

})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
/* ═══════════ DISCOVER EGYPT — Dynamic Gallery ═══════════ */
(function(){
  var isAr = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
  var galleryData = [
    {
      src: '/images/spencer-davis-ONVA6s03hg8-unsplash.webp', cat: 'historical', w: 1600, h: 1067,
      title: isAr ? 'أهرامات الجيزة وأبو الهول' : 'Great Sphinx & Giza Plateau',
      desc: isAr ? 'الهرم الأكبر وتمثال أبو الهول في الجيزة.' : 'The Great Pyramid of Khufu and the Great Sphinx.',
      transit: isAr ? 'الجيزة • ~25 دقيقة بالسيارة من الشيخ زايد' : 'Giza Plateau • ~25 min drive from Sheikh Zayed',
      fact: isAr ? 'نُحت تمثال أبو الهول من كتلة صخرية جيرية واحدة بطول 73 متراً في عهد الملك خفرع.' : 'Carved from a single limestone ridge 73m long during Pharaoh Khafre’s reign.',
      bestTime: isAr ? 'الصباح الباكر (7:30–9:30 صباحاً) لتجنب الشمس وحرارة الظهيرة.' : 'Early morning (7:30–9:30 AM) for cool air and soft light.',
      tip: isAr ? 'جولة بسيارة خاصة مكيفة مع توقفات مريحة دون مشي طويل بعد الجراحة.' : 'Private air-conditioned vehicle with seated panoramic stops—zero strenuous walking.'
    },
    {
      src: '/images/shreyas-nair-AA3QOukE92w-unsplash.webp', cat: 'historical', w: 1200, h: 900,
      title: isAr ? 'قدس أقداس معبد أبو سمبل' : 'Abu Simbel Inner Sanctuary',
      desc: isAr ? 'التماثيل الأربعة المنحوتة في صخر جبل النوبة.' : 'The four rock-cut statues inside Ramesses II’s sanctuary.',
      transit: isAr ? 'أسوان • رحلة طيران ~45 دقيقة من أسوان (أو ~1 ساعة و40 دقيقة مباشرة من القاهرة)' : 'Aswan • ~45 min domestic flight from Aswan (or ~1h 40m direct from Cairo)',
      fact: isAr ? 'تتعامد الشمس داخل قدس الأقداس مرتين سنوياً لتضيء ثلاثة تماثيل وتترك بتاح في الظل.' : 'Solar alignment illuminates three statues twice yearly while leaving Ptah in shadow.',
      bestTime: isAr ? 'الرحلة الصباحية المبكرة من أسوان بعد استقرار اللثة في الأسبوع الثاني.' : 'Morning excursion from Aswan during Week 2 recovery.',
      tip: isAr ? 'اصطحب معك وسادة رقبة طبية وقنينة ماء بارد خلال الرحلة الجوية القصيرة.' : 'Pack a travel neck pillow and chilled water for the short morning flight.'
    },
    {
      src: '/images/mo-gabrail-iuC3w8mLDcs-unsplash.webp', cat: 'historical', w: 1200, h: 900,
      title: isAr ? 'معبد حتحور في دندرة' : 'Temple of Hathor at Dendera',
      desc: isAr ? 'صالة الأعمدة وسقف الفلك الملون في قنا.' : 'Hypostyle hall reliefs and preserved astronomical ceiling.',
      transit: isAr ? 'قنا • ساعة ونصف بالسيارة شمال الأقصر (طيران 60 دقيقة من القاهرة)' : 'Qena • ~1.5 hr drive north of Luxor (60 min flight from Cairo)',
      fact: isAr ? 'تحتفظ أسقفه بألوان اللازورد والذهب الأصلية التي تجسد الأبراج الفلكية المصرية القديمة.' : 'Its ceiling retains original lapis-blue pigments depicting ancient Egyptian zodiac constellations.',
      bestTime: isAr ? 'منتصف الصباح داخل القاعة المسقوفة المظللة بعيداً عن الشمس المباشرة.' : 'Mid-morning—its roofed sandstone halls provide natural shade.',
      tip: isAr ? 'أرضيات المعبد مستوية ومناسبة للمشي الهادئ دون إجهاد بدني.' : 'Flat stone walkways make this an effortless, low-impact cultural visit.'
    },
    {
      src: '/images/ahmed-shabana-ADa9bb3tqR4-unsplash.webp', cat: 'historical', w: 676, h: 1200,
      title: isAr ? 'صرح معبد الأقصر وتمثال رمسيس' : 'Luxor Temple Pylon & Ramesses II',
      desc: isAr ? 'واجهة المعبد المهيبة وتماثيل رمسيس الثاني الجرانيتية.' : 'Monumental sandstone pylon flanked by seated granite colossi.',
      transit: isAr ? 'قلب الأقصر • 15 دقيقة من مطار الأقصر الدولي' : 'Central Luxor • 15 min drive from Luxor Airport',
      fact: isAr ? 'استُخدم المعبد لتتويج الملوك وشهد إضافات معمارية متواصلة من أمنحتب الثالث حتى رمسيس الثاني.' : 'Dedicated to royal rejuvenation with monumental additions from Amenhotep III to Ramesses II.',
      bestTime: isAr ? 'قبيل الغروب (5:00–7:00 مساءً) مع الإضاءة الليلية المعتدلة الحرارة.' : 'Sunset (5:00–7:00 PM) when evening floodlights illuminate the colonnade.',
      tip: isAr ? 'يقع مباشرة على كورنيش النيل ويمكن دمجه مع عشاء خفيف للأطعمة اللينة.' : 'Located directly on the Nile Corniche—easy return to your hotel for soft-diet dining.'
    },
    {
      src: '/images/martijn-vonk-jaqKMULkw2M-unsplash.webp', cat: 'historical', w: 1200, h: 800,
      title: isAr ? 'معبد فيلة (جزيرة أجيليكا)' : 'Philae Temple (Agilkia Island)',
      desc: isAr ? 'معبد إيزيس العائم على مياه النيل في أسوان.' : 'The Island Temple of Isis rising above the Nile in Aswan.',
      transit: isAr ? 'أسوان • 20 دقيقة من المدينة + قارب نهري هادئ 10 دقائق' : 'Aswan • 20 min drive + 10 min calm motorboat crossing',
      fact: isAr ? 'فُكك المعبد بالكامل ونُقل حجراً بحجر إلى جزيرة أجيليكا في حملة اليونسكو لإنقاذ آثار النوبة.' : 'Dismantled into 40,000 blocks and relocated to Agilkia Island during UNESCO’s Nubia campaign.',
      bestTime: isAr ? 'الثامنة صباحاً قبل وصول المجموعات السياحية ومع نسيم النيل اللطيف.' : '8:00 AM for quiet courtyards and cool Nile breezes.',
      tip: isAr ? 'تتوفر مقاعد مظللة على الجزيرة ومسارات مريحة بعد القارب النهري الهادئ.' : 'Shaded stone benches along the colonnade allow frequent rest breaks.'
    },
    {
      src: '/images/dmitrii-zhodzishskii-4rXHE9XeW_A-unsplash.webp', cat: 'historical', w: 1200, h: 800,
      title: isAr ? 'كشك تراجان — معبد فيلة' : "Trajan's Kiosk at Philae",
      desc: isAr ? 'الجناح الروماني ذو الأعمدة النباتية المطلة على النيل.' : 'Open-air sandstone pavilion with floral capitals overlooking the Nile.',
      transit: isAr ? 'جزيرة أجيليكا، أسوان • رحلة نيلية هادئة من مرسى فيلة' : 'Agilkia Island, Aswan • Calm Nile boat ride from Shellal pier',
      fact: isAr ? 'شُيد كمحطة احتفالية للمراكب المقدسة ويتميز بأعمدة ذات تيجان مركبة بدون سقف حجري.' : 'Built as a ceremonial pavilion featuring 14 columns with intricately carved floral capitals.',
      bestTime: isAr ? 'الصباح أو قبيل الغروب للاستمتاع بانعكاس الأعمدة الذهبية على النيل.' : 'Late afternoon for golden reflections across the Nile water.',
      tip: isAr ? 'مثالي لالتقاط صور تذكارية هادئة دون صعود سلالم أو مجهود.' : 'Level waterfront terrace—ideal for relaxed sightseeing and photography.'
    },
    {
      src: '/images/dmitrii-zhodzishskii-5aEHOQrb2Qk-unsplash.webp', cat: 'historical', w: 1200, h: 800,
      title: isAr ? 'مقبرة رمسيس الخامس والسادس (KV9)' : 'Tomb of Ramesses V & VI (KV9)',
      desc: isAr ? 'الرسوم الجدارية الملونة في وادي الملوك بالأقصر.' : 'Vividly preserved royal funerary reliefs in the Valley of the Kings.',
      transit: isAr ? 'البر الغربي، الأقصر • 30 دقيقة من الفنادق النيلية' : 'West Bank, Luxor • 30 min drive from East Bank hotels',
      fact: isAr ? 'تُعد من أكثر مقابر وادي الملوك اكتمالاً بألوان السقف الفلكي التي لم تبهت منذ 3,000 عام.' : 'One of the best-preserved royal tombs, showcasing 3,000-year-old astronomical ceiling murals.',
      bestTime: isAr ? 'السابعة صباحاً فور فتح الوادي لتفادي حرارة الصخور.' : '7:00 AM at opening for cool desert air.',
      tip: isAr ? 'ممر خشبي مائل مريح ومضاء بالكامل دون درجات سلم حادة.' : 'Gentle wooden ramp walkway inside—no steep stair climbing required.'
    },
    {
      src: '/images/thales-botelho-de-sousa-MB2eoqiNKiw-unsplash.webp', cat: 'cairo', w: 1200, h: 723,
      title: isAr ? 'خان الخليلي — القاهرة التاريخية' : 'Khan el-Khalili Historic Bazaar',
      desc: isAr ? 'أزقة النحاس والفوانيس والمقاهي التراثية في قلب القاهرة.' : '14th-century Mamluk bazaar famed for brass lanterns and cafes.',
      transit: isAr ? 'وسط القاهرة التاريخية • ~45 دقيقة من الشيخ زايد' : 'Islamic Cairo • ~45 min drive from Sheikh Zayed',
      fact: isAr ? 'تأسس سوق خان الخليلي عام 1382م في العصر المملوكي ولا يزال مركزاً حياً للحرف اليدوية.' : 'Established in 1382 CE during the Mamluk era and still home to traditional coppersmiths.',
      bestTime: isAr ? 'بعد العصر حتى السابعة مساءً حيث تضاء الفوانيس ويعتدل الجو.' : 'Late afternoon into dusk when handmade brass lanterns illuminate the arches.',
      tip: isAr ? 'اطلب شاي النعناع الدافئ (غير المغلي) في مقهى الفيشاوي أثناء جلوسك للراحة.' : 'Pause at a shaded heritage cafe for lukewarm mint tea and gentle rest.'
    },
    {
      src: '/images/mohamed-ahmed-hXVQFxodBuY-unsplash.webp', cat: 'cairo', w: 900, h: 1200,
      title: isAr ? 'جزيرة الزمالك وإطلالة برج القاهرة' : 'Zamalek Island & Nile Skyline',
      desc: isAr ? 'إطلالة بانورامية على دار الأوبرا وجسور النيل في القاهرة.' : 'Panoramic view over Cairo Opera House and the Nile bridges.',
      transit: isAr ? 'الزمالك، وسط القاهرة • ~35 دقيقة من الشيخ زايد' : 'Zamalek, Central Cairo • ~35 min drive from Sheikh Zayed',
      fact: isAr ? 'ترتفع قمة برج القاهرة 187 متراً على شكل زهرة اللوتس الفرعونية وتطل على النيل والجيزة.' : 'Cairo Tower rises 187m in a lotus-lattice design overlooking the Nile and Giza.',
      bestTime: isAr ? 'وقت الغروب للاستمتاع بصفاء الأفق قبل العشاء.' : 'Golden hour before sunset for clear views toward the Giza horizon.',
      tip: isAr ? 'صعود مريح بالمصعد دون أي مجهود بدني، مع خيارات مطاعم هادئة قريبة.' : 'Direct elevator access to the observation deck—zero walking strain.'
    },
    {
      src: '/images/geoff-trodd-7lsPi2Znk_M-unsplash.webp', cat: 'redsea', w: 1200, h: 675,
      title: isAr ? 'شعاب محمية رأس محمد — البحر الأحمر' : 'Ras Mohammed Reef, Red Sea',
      desc: isAr ? 'مياه فيروزية وشعاب مرجانية عالمية في جنوب سيناء.' : 'Crystal-clear turquoise waters and protected coral reefs.',
      transit: isAr ? 'شرم الشيخ • رحلة طيران ساعة واحدة من مطار القاهرة' : 'Sharm El Sheikh • 1 hr domestic flight from Cairo',
      fact: isAr ? 'تلتقي عندها تيارات خليج السويس وخليج العقبة لتشكل واحدة من أغنى البيئات المرجانية.' : 'Where the Gulfs of Suez and Aqaba meet, nurturing over 200 coral species.',
      bestTime: isAr ? 'فترة النقاهة بعد تثبيت التركيبة النهائية أو خلال الأسبوع الثاني.' : 'Ideal for final recovery days after prosthetic fitting.',
      tip: isAr ? 'استمتع بالسباحة الهادئة أو القوارب الزجاجية وتجنب الغوص العميق قبل موافقة الجراح.' : 'Stick to relaxing beachfront lounging or glass-bottom boats until cleared for diving.'
    },
    {
      src: '/images/bahaa-mourad-EitGuBFJ7l0-unsplash.webp', cat: 'coast', w: 1200, h: 674,
      title: isAr ? 'شاطئ عجيبة — مرسى مطروح' : 'Agiba Beach, Marsa Matrouh',
      desc: isAr ? 'خلجان المتوسط الفيروزية والمنحدرات الصخرية البيضاء.' : 'Turquoise Mediterranean cove framed by sculpted white cliffs.',
      transit: isAr ? 'الساحل الشمالي • ~4.5 إلى 5 ساعات بالسيارة من الشيخ زايد أو رحلة طيران قصيرة' : 'Mediterranean Coast • ~4.5–5 hr drive from Sheikh Zayed (or short flight)',
      fact: isAr ? 'تشتهر مياهها بتدرجات اللون الفيروزي النقية الناتجة عن القاع الرملي الكلسي الأبيض.' : 'Famed for brilliant turquoise gradients created by pale limestone sea beds.',
      bestTime: isAr ? 'من مايو إلى أكتوبر في الصباح الباكر لهدوء البحر.' : 'May–October mornings for calm sea breezes and quiet coves.',
      tip: isAr ? 'مثالي للاستجمام الهادئ على الشاطئ مع عائلتك بعد إتمام جلسات العلاج.' : 'Best suited for calm family beach relaxation after completing clinical sessions.'
    },
    {
      src: '/images/bogdan-kupriets-5_cDMmfONWs-unsplash.webp', cat: 'coast', w: 900, h: 1200,
      title: isAr ? 'كورنيش وميناء الإسكندرية' : 'Alexandria Corniche & Harbor',
      desc: isAr ? 'إطلالة البحر المتوسط التاريخية ونسيم الإسكندرية العليل.' : 'Historic Mediterranean crescent promenade and seafront harbor.',
      transit: isAr ? 'الإسكندرية • ~2.5 ساعة من الشيخ زايد عبر الطريق الصحراوي' : 'Alexandria • ~2.5 hr highway drive from Sheikh Zayed',
      fact: isAr ? 'تحتضن الميناء الشرقي الذي كان يضم فنار الإسكندرية القديم ومكتبتها العريقة.' : 'Curves around the ancient Eastern Harbor, historic site of the Pharos Lighthouse.',
      bestTime: isAr ? 'بعد الظهيرة على طول الكورنيش في أجواء متوسطية معتدلة.' : 'Afternoon coastal strolls with refreshing Mediterranean sea air.',
      tip: isAr ? 'استمتع بوجبات الأسماك الطرية والمشروبات الباردة في مطاعم الميناء الهادئة.' : 'Enjoy soft grilled seafood and fresh juices at seafront restaurants.'
    }
  ];

  var track = document.getElementById('galleryTrack');
  var tabs = document.querySelectorAll('.gallery-tab');
  var lightbox = document.getElementById('galleryLightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lightboxTitle = document.getElementById('lightboxTitle');
  var lightboxDesc = document.getElementById('lightboxDesc');

  if (!track) return;

  var labels = isAr ? {
    flipBtn: 'تفاصيل المعلم ←',
    backBtn: 'العودة للصورة →',
    transit: 'الموقع ومدة الوصول',
    fact: 'معلومة تاريخية',
    bestTime: 'أفضل وقت للزيارة',
    tip: 'نصيحة لراحتك'
  } : {
    flipBtn: 'Landmark Guide →',
    backBtn: '← Back to Photo',
    transit: 'Location & Transit',
    fact: 'Heritage Note',
    bestTime: 'Best Recovery Window',
    tip: 'Patient Comfort Tip'
  };

  function createSvgCorners() {
    return '<span class="pharaonic-corner tl" aria-hidden="true"></span>' +
           '<span class="pharaonic-corner tr" aria-hidden="true"></span>' +
           '<span class="pharaonic-corner bl" aria-hidden="true"></span>' +
           '<span class="pharaonic-corner br" aria-hidden="true"></span>';
  }

  function render(category) {
    var items = category === 'all' ? galleryData : galleryData.filter(function(i){ return i.cat === category; });
    var frag = document.createDocumentFragment();

    items.forEach(function(item) {
      var card = document.createElement('article');
      card.className = 'pharaonic-flip-card gallery-card';
      card.innerHTML =
        '<div class="pharaonic-flip-inner">' +
          '<div class="pharaonic-face pharaonic-front">' +
            createSvgCorners() +
            '<img src="' + item.src + '" loading="lazy" decoding="async" width="' + item.w + '" height="' + item.h + '" alt="' + item.title + ' — ' + item.desc + '">' +
            '<div class="gallery-card-overlay"></div>' +
            '<div class="gallery-card-text">' +
              '<h3>' + item.title + '</h3>' +
              '<p>' + item.desc + '</p>' +
              '<button type="button" class="pharaonic-flip-btn" aria-expanded="false">' + labels.flipBtn + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="pharaonic-face pharaonic-back">' +
            createSvgCorners() +
            '<div class="pharaonic-back-head"><span class="pharaonic-cartouche">' + item.title + '</span></div>' +
            '<dl class="pharaonic-facts">' +
              '<div><dt>' + labels.transit + '</dt><dd>' + item.transit + '</dd></div>' +
              '<div><dt>' + labels.fact + '</dt><dd>' + item.fact + '</dd></div>' +
              '<div><dt>' + labels.bestTime + '</dt><dd>' + item.bestTime + '</dd></div>' +
              '<div><dt>' + labels.tip + '</dt><dd>' + item.tip + '</dd></div>' +
            '</dl>' +
            '<button type="button" class="pharaonic-flip-btn pharaonic-flip-back" aria-expanded="true">' + labels.backBtn + '</button>' +
          '</div>' +
        '</div>';
      frag.appendChild(card);
    });

    track.replaceChildren(frag);
    track.scrollLeft = 0;

    track.querySelectorAll('.pharaonic-flip-card img').forEach(function(img) {
      img.addEventListener('error', function() {
        var card = this.closest('.pharaonic-flip-card');
        if (card) card.style.display = 'none';
      }, { once: true });
    });
  }

  tabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
      tabs.forEach(function(t) { t.classList.remove('active'); });
      tab.classList.add('active');
      render(tab.dataset.cat);
    });
  });

  track.addEventListener('click', function(e) {
    var flipBtn = e.target.closest('.pharaonic-flip-btn');
    var card = e.target.closest('.pharaonic-flip-card');
    if (!card) return;
    if (flipBtn) {
      e.stopPropagation();
      var flipped = card.classList.toggle('is-flipped');
      card.querySelectorAll('.pharaonic-flip-btn').forEach(function(btn) {
        btn.setAttribute('aria-expanded', flipped ? 'true' : 'false');
      });
      return;
    }
    if (card.classList.contains('is-flipped')) return;
    var img = card.querySelector('img');
    if (!img || !img.src) return;
    var title = card.querySelector('h3').textContent;
    const desc = card.querySelector('p').textContent;
    lightboxImg.src = img.src;
    lightboxImg.alt = title + ' — ' + desc;
    lightboxTitle.textContent = title;
    lightboxDesc.textContent = desc;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  });

  function closeLightbox(){
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  var lbClose = document.getElementById('lightboxClose');
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) lightbox.addEventListener('click', (e) => { if(e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeLightbox(); });

  const prev = document.getElementById('galleryPrev');
  const next = document.getElementById('galleryNext');
  if(prev) prev.addEventListener('click', () => track.scrollBy({left:-340, behavior:'smooth'}));
  if(next) next.addEventListener('click', () => track.scrollBy({left:340, behavior:'smooth'}));

  render('all');
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
/* FIXED STICKY TOC — Optimized with requestAnimationFrame and Cached Positions */
(function(){
  const toc = document.getElementById('stickyToc');
  if (!toc) return;
  const dots = toc.querySelectorAll('.toc-dot');
  const sections = Array.from(dots).map(d => document.querySelector(d.getAttribute('href'))).filter(Boolean);
  let sectionTops = [];

  function calcTops() {
    sectionTops = sections.map(sec => ({
      id: sec.id,
      top: sec.getBoundingClientRect().top + window.scrollY - 200
    }));
  }

  let ticking = false;
  function updateToc(){
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollY = window.scrollY;
      if (scrollY > 600) toc.classList.add('show');
      else toc.classList.remove('show');

      let current = null;
      for (let i = 0; i < sectionTops.length; i++) {
        if (scrollY >= sectionTops[i].top) current = sectionTops[i].id;
      }

      dots.forEach(d => {
        d.classList.toggle('active', d.getAttribute('href') === '#' + current);
      });
      ticking = false;
    });
  }

  window.addEventListener('load', calcTops);
  window.addEventListener('resize', () => { calcTops(); updateToc(); });
  window.addEventListener('scroll', updateToc, {passive: true});
  calcTops();
  updateToc();
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
(function() {
  'use strict';

  /* ═══════════════════════════════════════════
     A/B TESTING SUITE v2.0
     - Unified variant assignment
     - GA4 event tracking (impression + click + conversion)
     - localStorage persistence
     - GDPR-compliant: no personal data collected
     ═══════════════════════════════════════════ */

  // ─── Helper: Get or assign variant ───
  function getVariant(testName, variants) {
    const key = 'ab_' + testName;
    let variant = localStorage.getItem(key);
    if (!variant || !variants.includes(variant)) {
      variant = variants[Math.floor(Math.random() * variants.length)];
      localStorage.setItem(key, variant);
    }
    return variant;
  }

  // ─── Helper: Track GA4 event ───
  function trackEvent(eventName, params) {
    if (typeof gtag === 'function') {
      gtag('event', eventName, Object.assign({
        event_category: 'AB Testing',
        event_label: params.test_name + '_' + params.variant
      }, params));
    }
    // Also push to dataLayer for GTM
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({
      event: eventName,
      event_category: 'AB Testing'
    }, params));
  }

  // ═══ TEST 1: Hero CTA Text ═══
  (function() {
    const TEST = 'hero_cta_text';
    const VARIANTS = ['A', 'B', 'C'];
    const variant = getVariant(TEST, VARIANTS);

    const heroCta = document.getElementById('heroMainCta');
    if (!heroCta) return;
    const isArabic = document.documentElement.dir === 'rtl' || (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
    const arrow = '<span class="hero-cta-arrow" aria-hidden="true">→</span>';

    // Apply variant
    if (variant === 'B') {
      heroCta[isArabic ? 'innerHTML' : 'textContent'] = isArabic
        ? 'احصل على خطتي العلاجية المجانية ' + arrow
        : 'Get My Free Treatment Plan →';
    } else if (variant === 'C') {
      heroCta[isArabic ? 'innerHTML' : 'textContent'] = isArabic
        ? 'وفّر 60–75% — ابدأ مراجعتك المجانية ' + arrow
        : 'Save 60–75% — Start Free Review →';
    }
    // Variant A = default (Request Clinical Review)

    // Track impression (when CTA enters viewport)
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            trackEvent('ab_test_impression', { test_name: TEST, variant: variant });
            observer.disconnect();
          }
        });
      }, { threshold: 0.5 });
      observer.observe(heroCta);
    } else {
      trackEvent('ab_test_impression', { test_name: TEST, variant: variant });
    }

    // Track click
    heroCta.addEventListener('click', () => {
      trackEvent('ab_test_click', { test_name: TEST, variant: variant });
    });
  })();

  // ═══ TEST 2: Price Anchoring (Premium Package) ═══
  (function() {
    const TEST = 'price_anchoring';
    const VARIANTS = ['A', 'B'];
    const variant = getVariant(TEST, VARIANTS);

    const priceEl = document.getElementById('premiumPrice');
    if (!priceEl) return;

    if (variant === 'B') {
      var paintPremiumPrice = function() {
        var fmt = window.NSC && window.NSC.formatMoney
          ? window.NSC.formatMoney
          : function(v) { return '$' + Math.round(Number(v)).toLocaleString('en-US'); };
        var code = window.NSC && window.NSC.currency ? window.NSC.currency.get() : 'USD';
        priceEl.innerHTML = '<span style="text-decoration:line-through;color:#8FA1B2;font-size:1.2rem;font-family:sans-serif;font-weight:400;margin-right:8px;">' + fmt(1700) + '</span> + ' + fmt(3600) + ' <span class="text-base font-sans font-normal text-nile-muted" data-price-code>' + code + '</span>';
      };
      paintPremiumPrice();
      document.addEventListener('currencychange', paintPremiumPrice);
    }

    trackEvent('ab_test_impression', { test_name: TEST, variant: variant });

    const card = priceEl.closest('.card');
    if (card) {
      const selectBtn = card.querySelector('.btn-gold, .btn-outline-dark');
      if (selectBtn) {
        selectBtn.addEventListener('click', () => {
          trackEvent('ab_test_click', { test_name: TEST, variant: variant });
        });
      }
    }
  })();

  // ═══ TEST 3: Founding Patients — Urgency Message ═══
  (function() {
    const TEST = 'founding_urgency';
    const VARIANTS = ['A', 'B'];
    const variant = getVariant(TEST, VARIANTS);

    // دوّر على لينك "Check Current Availability" في قسم founding patients
    const availabilityLink = document.querySelector('#reviews a[href*="Founding"]');
    if (!availabilityLink) {
      trackEvent('ab_test_impression', { test_name: TEST, variant: variant });
      return;
    }

    if (variant === 'B') {
      const urgencyEl = document.createElement('p');
      urgencyEl.className = 'text-nile-gold text-xs italic mt-3';
      urgencyEl.textContent = 'Limited to 20 founding patients — first-come, first-served.';
      availabilityLink.parentElement.appendChild(urgencyEl);
    }

    trackEvent('ab_test_impression', { test_name: TEST, variant: variant });
  })();

})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
(function(){
  'use strict';

  /* ═══════════════════════════════════════════
     STICKY CTA — Show after scroll, hide on click
     ═══════════════════════════════════════════ */
  const stickyCta = document.getElementById('stickyCta');
  if (stickyCta) {
    let ctaDismissed = sessionStorage.getItem('stickyCtaDismissed') === 'true';
    let stickyTick = false;

    function updateSticky() {
      if (stickyTick || ctaDismissed) return;
      stickyTick = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const vh = window.innerHeight;
        const docH = document.documentElement.scrollHeight;
        // Show between 800px scroll and 90% of page
        if (y > 800 && y < docH - vh - 400) {
          stickyCta.classList.add('show');
          stickyCta.setAttribute('aria-hidden', 'false');
        } else {
          stickyCta.classList.remove('show');
          stickyCta.setAttribute('aria-hidden', 'true');
        }
        stickyTick = false;
      });
    }

    window.addEventListener('scroll', updateSticky, { passive: true });
    updateSticky();

    // Close button
    const closeBtn = stickyCta.querySelector('.sticky-cta-btn-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        ctaDismissed = true;
        sessionStorage.setItem('stickyCtaDismissed', 'true');
        stickyCta.classList.remove('show');
        stickyCta.setAttribute('aria-hidden', 'true');
      });
    }

    // Hide on primary click (navigating to consult)
    const primaryBtn = stickyCta.querySelector('.sticky-cta-btn-primary');
    if (primaryBtn) {
      primaryBtn.addEventListener('click', () => {
        stickyCta.classList.remove('show');
      });
    }
  }

  /* ═══════════════════════════════════════════
     EXIT INTENT POPUP
     - Triggers on: mouseleave (desktop) + back button (mobile)
     - Fires only ONCE per session
     - Fires only after 15s on page (avoid spam)
     - Doesn't fire if user already submitted lead
     ═══════════════════════════════════════════ */
  const exitPopup = document.getElementById('exitPopup');
  if (!exitPopup) return;

  const DISMISS_KEY = 'exitPopupDismissed_v1';
  const SUBMITTED_KEY = 'nile_leads';

  // Already dismissed this session?
  if (sessionStorage.getItem(DISMISS_KEY) === 'true') return;

  // Already submitted a lead?
  try {
    const leads = JSON.parse(localStorage.getItem(SUBMITTED_KEY) || '[]');
    if (leads.length > 0) return;
  } catch(e) {}

  let popupShown = false;
  let timeOnPage = Date.now();
  const MIN_TIME_MS = 15000; // 15s

  function showPopup() {
    if (popupShown) return;
    if (Date.now() - timeOnPage < MIN_TIME_MS) return;
    popupShown = true;
    exitPopup.classList.add('open');
    exitPopup.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    // Track event
    if (typeof gtag === 'function') {
      gtag('event', 'exit_intent_shown', { event_category: 'Engagement' });
    }
  }

  function closePopup() {
    exitPopup.classList.remove('open');
    exitPopup.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    sessionStorage.setItem(DISMISS_KEY, 'true');
    if (typeof gtag === 'function') {
      gtag('event', 'exit_intent_dismissed', { event_category: 'Engagement' });
    }
  }

  // ─── Trigger 1: Mouse leaves through TOP of viewport (desktop) ───
  document.addEventListener('mouseleave', (e) => {
    if (e.clientY <= 0) showPopup();
  });

  // ─── Trigger 2: Mobile — history back button (once per session) ───
  var backTriggerUsed = false;
  if (window.history && window.history.pushState) {
    try {
      history.pushState({ backGuard: true }, '', location.href);
      window.addEventListener('popstate', () => {
        if (backTriggerUsed) {
          // المستخدم قرر يمشي خلاص — سيبه يرجع
          return;
        }
        backTriggerUsed = true;
        showPopup();
        // أعد الضغط مرة واحدة بس عشان مايمشيش دلوقتي
        history.pushState({ backGuard: true }, '', location.href);
      }, { passive: true });
    } catch(e) {}
  }

  // ─── Trigger 3: Fallback — after 45s + scroll near bottom ───
  let fallbackTriggered = false;
  window.addEventListener('scroll', () => {
    if (fallbackTriggered || popupShown) return;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    // If user has been on page > 45s AND scrolled 75% down
    if (Date.now() - timeOnPage > 45000 && y > docH * 0.75) {
      fallbackTriggered = true;
      showPopup();
    }
  }, { passive: true });

  // ─── Close handlers ───
  exitPopup.querySelector('.exit-popup-close').addEventListener('click', closePopup);
  exitPopup.querySelector('.exit-popup-skip').addEventListener('click', closePopup);
  exitPopup.querySelector('.exit-popup-overlay').addEventListener('click', closePopup);

  // ESC key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && exitPopup.classList.contains('open')) closePopup();
  });

  // ─── Form submit ───
  const form = document.getElementById('exitForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (form.querySelector('input[type="email"]') || {}).value || '';

      // Save lead
      try {
        const leads = JSON.parse(localStorage.getItem(SUBMITTED_KEY) || '[]');
        leads.push({ email, timestamp: Date.now(), source: 'exit_intent_popup' });
        localStorage.setItem(SUBMITTED_KEY, JSON.stringify(leads));
      } catch(e2) {}

      // Open WhatsApp
      const msg = encodeURIComponent(`Hi Nile Smile, I'd like a free X-ray review. My email: ${email}`);
      const wa = document.createElement('a');
      wa.href = 'https://wa.me/201503308333?text=' + msg;
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.style.display = 'none';
      document.body.appendChild(wa);
      wa.click();
      setTimeout(() => document.body.removeChild(wa), 100);

      // Track
      if (typeof gtag === 'function') {
        gtag('event', 'exit_intent_conversion', {
          event_category: 'Lead',
          value: 1
        });
      }

      // Show success state
      const box = exitPopup.querySelector('.exit-popup-box');
      const successTpl = document.getElementById('exitSuccessTemplate');
      if (box && successTpl) {
        const closeBtn = box.querySelector('.exit-popup-close');
        const frag = document.createDocumentFragment();
        if (closeBtn) frag.appendChild(closeBtn);
        frag.appendChild(successTpl.content.cloneNode(true));
        box.replaceChildren(frag);
      }

      // Auto-close after 6s
      setTimeout(() => closePopup(), 6000);
    });
  }

})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [unifiedProofHubScript] */
try {
(function(){
  'use strict';
  function initBASliders(){
    var sliders = document.querySelectorAll('.ba-slider[data-ba-slider]');
    if (!sliders.length) return;
    var isArabic = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
    var sep = isArabic ? String.fromCharCode(0x60C) + ' ' : ', ';
    var items = [];
    Array.prototype.forEach.call(sliders, function(slider){
      var range = slider.querySelector('.ba-range');
      if (!range) return;
      var beforeLabel = slider.querySelector('.ba-label-before');
      var afterLabel = slider.querySelector('.ba-label-after');
      var beforeText = beforeLabel ? beforeLabel.textContent.trim() : 'Before';
      var afterText = afterLabel ? afterLabel.textContent.trim() : 'After';
      function render(pct){
        pct = Math.max(0, Math.min(100, Number(pct) || 0));
        var beforePct = Math.round(pct);
        var afterPct = 100 - beforePct;
        slider.style.setProperty('--pos', pct + '%');
        if (beforeLabel) beforeLabel.style.opacity = pct < 16 ? '0' : '1';
        if (afterLabel) afterLabel.style.opacity = pct > 84 ? '0' : '1';
        range.setAttribute('aria-valuetext', beforePct + '% ' + beforeText + sep + afterPct + '% ' + afterText);
      }
      range.addEventListener('input', function(){ cancelSweep(false); render(range.value); });
      range.addEventListener('change', function(){ render(range.value); });
      slider.addEventListener('pointerdown', function(){ cancelSweep(true); }, true);
      slider.addEventListener('keydown', function(){ cancelSweep(true); }, true);
      items.push({ slider: slider, range: range, render: render });
      render(range.value);
    });
    if (!items.length) return;

    var reduceMotion = false;
    try {
      reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { reduceMotion = false; }

    var rafId = null;
    var sweeping = false;
    var canceled = false;
    var sweepDone = false;

    function setAll(pct){
      pct = Math.max(0, Math.min(100, Number(pct) || 0));
      items.forEach(function(item){
        item.range.value = String(Math.round(pct));
        item.render(pct);
      });
    }
    function stopFrames(){
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      sweeping = false;
    }
    function cancelSweep(reset){
      if (!sweeping && rafId === null) return;
      canceled = true;
      stopFrames();
      if (reset) setAll(50);
    }
    function easeInOut(t){
      return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    }
    function runSweep(){
      if (sweeping || sweepDone || canceled || reduceMotion) return;
      sweepDone = true;
      sweeping = true;
      var duration = 1600;
      var start = null;
      function frame(ts){
        if (canceled || reduceMotion) {
          stopFrames();
          if (!canceled) setAll(50);
          return;
        }
        if (start === null) start = ts;
        var t = Math.max(0, Math.min(1, (ts - start) / duration));
        if (t >= 1) {
          stopFrames();
          setAll(50);
          return;
        }
        var pct;
        if (t < 0.35) pct = 50 + (30 - 50) * easeInOut(t / 0.35);
        else if (t < 0.7) pct = 30 + (70 - 30) * easeInOut((t - 0.35) / 0.35);
        else pct = 70 + (50 - 70) * easeInOut((t - 0.7) / 0.3);
        setAll(pct);
        rafId = requestAnimationFrame(frame);
      }
      rafId = requestAnimationFrame(frame);
    }
    function watchResults(){
      if (reduceMotion || canceled) return;
      var section = document.getElementById('results');
      if (!section || typeof IntersectionObserver === 'undefined') return;
      var io = new IntersectionObserver(function(entries){
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting) {
            io.disconnect();
            runSweep();
            break;
          }
        }
      }, { threshold: 0.25 });
      io.observe(section);
    }
    watchResults();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBASliders);
  } else {
    initBASliders();
  }
})();
} catch (e) { console.warn('[NSC:unifiedProofHubScript]', e); }

/* [inline] */
try {
(function(){
  'use strict';

  /* ═══════════════════════════════════════════
     CTA OPTIMIZATION LOGIC
     - Removes redundant buttons
     - Confirms primary CTA hierarchy
     - Tracks button count in console
     ═══════════════════════════════════════════ */

  function optimizeCTAs() {
    // ─── 1. إخفاء أزرار الباكدجات المكررة (نبقي زر واحد فقط) ───
    // Keep all 5 package buttons but they're now outline (via CSS)

    // ─── 2. حذف زر Refund (خلاص Read Full Terms بيفي بالغرض) ───
    const refundBtn = document.querySelector('#guarantees button[onclick*="refundModal"]');
    if (refundBtn) {
      refundBtn.remove();
    }

    // ─── 3. تبسيط CTA المكرر في Founding ───
    // (CSS handles visual downgrade)

    // ─── 4. إخفاء Quick Bar chips الزائدة ───
    ['founder', 'guarantees'].forEach(sec => {
      const chip = document.querySelector('.quick-chip[data-section="' + sec + '"]');
      if (chip) {
        chip.remove();
      }
    });

    // ─── 4b. الأقسام المخفية — تمت إزالتها لأنها مضافة للـORDER ───
    // (savings ظاهر الآن حسب ترتيب ORDER)

    // ─── 5. تبسيط CTA في Itemized (بيبقى text link) ───
    // (CSS handles it)

    // ─── 6. تحويل CTA المكرر في "Curated Tours" إلى text link ───
    // (CSS handles)

    // ─── 7. تأكيد إن كل الأزرار الأساسية بتوصل لـ consult ───
    document.querySelectorAll('.btn-gold').forEach(btn => {
      const href = btn.getAttribute('href');
      const onclick = btn.getAttribute('onclick') || '';
      if (href && !href.includes('#consult') && !href.includes('wa.me') && !onclick.includes('Modal')) {
        // Sadece log — don't change anything
        // console.log('Non-consult gold button:', btn.textContent.trim());
      }
    });

    // ─── 9. Track CTA clicks in GA4 ───
    document.querySelectorAll('.btn-gold, .btn-outline, .btn-outline-dark, .sticky-cta-btn-primary, .exit-popup-submit').forEach(btn => {
      btn.addEventListener('click', function() {
        const text = (this.textContent || '').trim().substring(0, 40);
        const href = this.getAttribute('href') || 'button';
        if (typeof gtag === 'function') {
          gtag('event', 'cta_click', {
            event_category: 'CTA',
            event_label: text,
            link_url: href
          });
        }
      });
    });
  }

  // شغل بعد تحميل الصفحة
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', optimizeCTAs);
  } else {
    optimizeCTAs();
  }

})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [mobileLuxeScript] */
try {
(function(){
  'use strict';
  var mqMobile = window.matchMedia('(max-width: 767px)');
  if (!mqMobile.matches) return;

  // Haptic feedback (اهتزاز خفيف عند اللمس - أندرويد فقط)
  function haptic(ms){
    if (navigator.vibrate) try { navigator.vibrate(ms||8); } catch(e){}
  }
  document.querySelectorAll('.sticky-mobile a, .quick-chip, .btn-gold, .btn-outline, .gallery-card').forEach(el=>{
    el.addEventListener('touchstart', ()=>haptic(8), {passive:true});
  });

  // Hero parallax ناعم
  const heroImg = document.getElementById('heroImg');
  if (heroImg && !heroImg.closest('.dental-home-hero') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let ticking = false;
    window.addEventListener('scroll', ()=>{
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(()=>{
        const y = window.scrollY;
        if (y < 600) heroImg.style.transform = `translateY(${y * 0.28}px) scale(1.06)`;
        ticking = false;
      });
    }, {passive:true});
  }

})();
} catch (e) { console.warn('[NSC:mobileLuxeScript]', e); }

/* [inline] */
try {
/* ═══════════════════ SEARCH ENGINE ═══════════════════ */
(function(){
  'use strict';

  var isAr = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0 || document.documentElement.dir === 'rtl';
  var prefix = isAr ? '/ar' : '';
  var ROUTES = {
    home: prefix + '/',
    packages: prefix + '/packages/',
    journey: prefix + '/journey/',
    science: prefix + '/science/',
    results: prefix + '/results/',
    faq: prefix + '/faq/'
  };
  var ROUTE_LABELS = isAr
    ? { home: 'الرئيسية', packages: 'الباقات', journey: 'الرحلة', science: 'العلم', results: 'النتائج', faq: 'الأسئلة الشائعة' }
    : { home: 'Home', packages: 'Packages', journey: 'Journey', science: 'Science', results: 'Results', faq: 'FAQ' };

  function normalizePath(pathname){
    var p = String(pathname || '/').replace(/index\.html$/i, '');
    p = p.replace(/\/+$/, '');
    return p || '/';
  }
  var currentPath = normalizePath(window.location.pathname);

  function normalizeText(value){
    var s = String(value == null ? '' : value).toLowerCase();
    if (s.normalize) s = s.normalize('NFKD');
    s = s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671\u0672\u0673]/g, '\u0627');
    s = s.replace(/\u0649/g, '\u064A');
    s = s.replace(/\u0626/g, '\u064A');
    s = s.replace(/\u0624/g, '\u0648');
    s = s.replace(/\u0629/g, '\u0647');
    s = s.replace(/[\u0660-\u0669]/g, function(d){ return String(d.charCodeAt(0) - 0x0660); });
    s = s.replace(/[\u06F0-\u06F9]/g, function(d){ return String(d.charCodeAt(0) - 0x06F0); });
    return s.replace(/\s+/g, ' ').trim();
  }

  /* ───── Build Search Index from all sections + global localized routes ───── */
  var searchIndex = [];
  var localIndex = [];
  var globalIndex = [];

  function buildGlobalIndex(){
    var entries = [];
    function add(routeKey, anchor, title, desc, kw, tags){
      entries.push({
        routeKey: routeKey,
        anchor: anchor,
        title: title,
        desc: desc,
        kw: kw,
        tags: tags
      });
    }

    if (!isAr) {
      add('home', 'price-anchor', 'Price Comparison & Savings', 'Compare founding prices and what a full smile costs in Egypt vs. abroad.', 'prices pricing price cost fees money save affordable comparison cheap quote', 'prices pricing cost');
      add('home', 'top-tier', 'Top Tier Signature Package', 'The premium full-mouth package with VIP concierge and clinical guarantees.', 'top tier signature vip package premium all-on-4 full arch price', 'packages prices top tier');
      add('home', 'trust-stats', 'Experience & Success Statistics', '10+ years, 20 specialists, 94.6% success rate, 24/7 support.', 'stats numbers experience success rate years trust', 'stats trust');
      add('home', 'trust', 'Accreditations & Professional Standards', 'Partner clinics accredited by GAHAR, ISO, EDA and ITI standards.', 'accreditations gahar iso eda iti standards trust clinics', 'accreditations trust');
      add('home', 'founder', 'Meet the Founder — Dr. Omar Fathi', 'BDS, Egyptian Dental Syndicate. Clinical authority, not sales.', 'founder doctor dentist clinician bds omar fathi syndicate licensed credentials', 'founder doctor');
      add('home', 'team', 'Our Specialists', 'Meet the clinicians and surgeons behind your treatment plan.', 'team specialists doctors surgeons dentists clinicians', 'team doctors');
      add('home', 'consult', 'Free Clinical Review', 'Send your X-ray or photos for a free treatment plan and fixed written pricing.', 'consult contact free review x-ray xray consultation form whatsapp', 'consult contact');
      add('home', 'xray-before-travel', 'X-Ray Before You Travel', 'How to share your imaging for a remote clinical review before booking.', 'xray x-ray cbct imaging scan before travel', 'xray imaging');

      add('packages', 'packages', 'Treatment Packages & Pricing', 'Essential, Premium and Top Tier packages with fixed written pricing.', 'packages package prices pricing cost all-on-4 implants full-arch money quote treatment plans', 'packages prices');
      add('packages', 'tier-essential', 'Essential Package — Founding Prices', 'Single implant, multiple implants and full-arch essential packages from $599.', 'essential basic silver single implant prices cost cheap affordable', 'packages essential prices');
      add('packages', 'tier-premium', 'Premium Package — European Standard', 'Premium implants, CBCT-guided planning and optional concierge add-ons from $700.', 'premium european standard package implants prices hotel transfers add-ons', 'packages premium prices');
      add('packages', 'tier-signature', 'Top Tier Signature Package', 'Signature VIP experience with comprehensive concierge and clinical care.', 'top tier signature vip gold package premium prices', 'packages top tier prices');
      add('packages', 'comparison', 'Compare Package Tiers', 'Side-by-side comparison of Essential, Premium and Top Tier inclusions.', 'comparison compare packages difference table tiers', 'compare packages');
      add('packages', 'turkey-rescue', 'Turkey Rescue Program', 'Revision and rescue planning for failed or complicated implants abroad.', 'turkey rescue revision failed complications', 'turkey rescue');
      add('packages', 'estimator', 'Cost Estimator', 'Estimate your treatment cost by country, treatment and hotel.', 'estimator calculator cost prices price estimate', 'prices calculator');
      add('packages', 'savings', 'Savings Calculator', 'See how much you save compared with treatment at home.', 'savings calculator compare prices cost save', 'prices savings');
      add('packages', 'payment', 'Payment & Milestones', 'Transparent payment schedule and secure milestone payments.', 'payment pay deposit milestone money installments', 'payment');

      add('journey', 'travel', 'Travel & Logistics', 'Flights, airport transfers, visas and planning your trip to Egypt.', 'travel flights airport transfer logistics visa', 'travel');
      add('journey', 'travel-addons', 'Hotels, Transfers & Concierge Add-Ons', 'Choose hotel tier and optional add-ons; hotel & transfers available from $700.', 'hotels hotel transfers add-ons concierge vip signature recovery care stay 700 packages', 'hotels transfers addons concierge travel');
      add('journey', 'curated-tours', 'Curated Tours & Experiences', 'Pyramids, Luxor, Nile cruises and guided tours around your treatment.', 'tours tour excursions pyramids luxor nile cruise sightseeing experiences', 'tours tourism');
      add('journey', 'discover-egypt', 'Discover Egypt', 'Explore Egypt during your recovery with curated experiences.', 'discover egypt gallery photos tourism tours', 'tourism tours');
      add('journey', 'location', 'Clinic Location', 'Find our clinic in Cairo/Giza with map and directions.', 'location address map clinic cairo giza directions', 'location clinic');
      add('journey', 'timeline', 'Day-by-Day Timeline', 'Your treatment and recovery schedule day by day.', 'timeline days schedule protocol journey', 'journey timeline');
      add('journey', 'recovery', 'Recovery — Week by Week', 'What to expect while healing after treatment.', 'recovery healing weeks aftercare', 'recovery');
      add('journey', 'risks', 'Risks & Complications', 'Honest information about implant risks and safety.', 'risks complications safety side effects', 'risks');
      add('journey', 'journey', 'Patient Journey', 'The step-by-step process from first review to final smile.', 'journey steps process timeline', 'journey');
      add('journey', 'why-egypt', 'Why Egypt', 'Why patients travel to Egypt for treatment.', 'egypt destination travel tourism location', 'egypt');

      add('science', 'science', 'Clinical Science', 'The evidence and clinical standards behind your treatment.', 'science evidence research implants biology', 'science');
      add('science', 'warranty-truth', 'Warranty — What Actually Travels', 'How implant warranties work and what your documents cover.', 'warranty warranties guarantee manufacturer clinic lifetime lot number', 'warranty guarantees');
      add('science', 'guarantees', 'Guarantees & Warranty', 'Written warranty, emergency support and patient rights.', 'warranty warranties guarantees refund protection policy rights', 'warranty guarantees');
      add('science', 'implant-passport', 'Implant Passport', 'Your implant documentation, lot numbers and QR verification.', 'implant passport lot number qr warranty claim', 'warranty passport');
      add('science', 'implant-systems', 'Implant Systems — Full Transparency', 'Straumann, Nobel and Osstem implant systems explained.', 'straumann nobel osstem implant brand comparison tier premium mid entry', 'implants');
      add('science', 'technology-stack', 'Technology Stack', 'CBCT, robotics, dynamic navigation and surgical guides.', 'cbct robotics dynamic navigation surgical guide ai technology xray', 'technology');
      add('science', 'doctor-credentials', 'Doctor Credentials', 'Licenses, syndicate registration and clinical experience.', 'credentials license syndicate msc phd experience doctor founder', 'doctor founder');
      add('science', 'verify-us', 'Verify Us — Credentials', 'How to verify licenses, accreditations and certificates.', 'verify license accreditation certificate documents', 'verify');
      add('science', 'brutal-truth', 'The Brutal Truth About Cheap Implants', 'Why low-cost generic implants carry extra risk.', 'cheap implant generic risk failure cost', 'implants');
      add('science', 'cost-of-cheap', 'The Real Cost of a Cheap Implant', 'Understanding revision and replacement costs.', 'cost cheap failure replacement redo prices', 'prices cost');

      add('results', 'results', 'Before & After — Clinical Cases', 'Real patient results and clinical case photos.', 'results before after gallery photos clinical cases smile', 'results');
      add('results', 'reviews', 'Founding Patients Program — Reviews', 'Reviews and testimonials from founding patients.', 'reviews testimonials patients trust founding', 'reviews');
      add('results', 'peace-of-mind', 'Peace of Mind', 'Aftercare and follow-up support after you return home.', 'peace of mind aftercare follow-up', 'aftercare');

      add('faq', 'faq', 'Frequently Asked Questions (FAQ)', 'Answers about packages, prices, warranty, travel, tours and treatment.', 'faq frequently asked questions answers help support', 'faq questions');
      add('faq', 'faq', 'Pricing & Payment — FAQ', 'Questions about founding prices, payment milestones and refunds.', 'faq prices pricing cost payment refund money', 'faq prices');
      add('faq', 'faq', 'Warranty & Guarantees — FAQ', 'Questions about written warranties and guarantees.', 'faq warranty warranties guarantee written', 'faq warranty');
      add('faq', 'faq', 'Travel, Hotels & Tours — FAQ', 'Questions about hotels, transfers, add-ons and tours.', 'faq travel hotel hotels tours transfers add-ons concierge', 'faq travel tours');
    } else {
      add('home', 'price-anchor', 'مقارنة الأسعار والتوفير', 'قارن الأسعار التأسيسية وتكلفة الابتسامة الكاملة في مصر مقارنة بالخارج.', 'الأسعار اسعار السعر سعر الأسعار prices pricing price cost التكلفة تكلفة توفير مقارنة أرخص', 'الأسعار التكلفة');
      add('home', 'top-tier', 'باقة المستوى الأول — سيجنتشر', 'الباقة الشاملة المميزة مع خدمة كونسيرج VIP وضمانات علاجية.', 'المستوى الأول الباقة المميزة top tier signature vip package premium تكلفة سعر', 'الباقات الأسعار');
      add('home', 'trust-stats', 'إحصائيات الخبرة والنجاح', 'أكثر من 10 سنوات، 20 أخصائياً، نسبة نجاح 94.6%، دعم 24/7.', 'إحصائيات أرقام خبرة نجاح سنوات trust stats', 'الثقة الإحصائيات');
      add('home', 'trust', 'الاعتمادات والمعايير المهنية', 'عيادات شريكة معتمدة وفق معايير GAHAR وISO وEDA وITI.', 'اعتمادات معايير جاهار أيزو trust accreditations gahar iso eda iti', 'الاعتمادات');
      add('home', 'founder', 'تعرف على المؤسس — د. عمر فتحي', 'بكالوريوس طب وجراحة الفم والأسنان، نقابة أطباء الأسنان المصرية. سلطة سريرية لا بيع.', 'المؤسس مؤسس الدكتور دكتور عمر فتحي founder doctor dentist clinician bds syndicate', 'المؤسس الطبيب');
      add('home', 'team', 'فريق الأخصائيين', 'تعرف على الأطباء والجراحين الذين يضعون خطة علاجك.', 'الفريق أخصائيين أطباء جراحين team specialists doctors surgeons', 'الفريق الأطباء');
      add('home', 'consult', 'المراجعة السريرية المجانية', 'أرسل أشعتك أو صورك للحصول على خطة علاجية مجانية وتسعير كتابي ثابت.', 'استشارة تواصل مراجعة مجانية أشعة أشعة سينية consult contact free review x-ray xray whatsapp', 'الاستشارة التواصل');
      add('home', 'xray-before-travel', 'الأشعة قبل السفر', 'كيف تشارك أشعتك للمراجعة السريرية عن بُعد قبل الحجز.', 'أشعة أشعة سينية cbct تصوير قبل السفر xray x-ray imaging', 'الأشعة');

      add('packages', 'packages', 'باقات العلاج والأسعار', 'باقات الأساسي والمميز والمستوى الأول بأسعار كتابية ثابتة.', 'الباقات باقات الباقة الأسعار اسعار الأسعار prices packages تكلفة زراعة كل الفم', 'الباقات الأسعار');
      add('packages', 'tier-essential', 'الباقة الأساسية — الأسعار التأسيسية', 'زرعة مفردة وزرعات متعددة وباقات الفم الكامل الأساسية تبدأ من 599 دولاراً.', 'الأساسي الأساسية الباقة الفضية essential basic silver prices cost', 'الباقات الأساسية الأسعار');
      add('packages', 'tier-premium', 'الباقة المميزة — المعيار الأوروبي', 'زرعات مميزة وتخطيط CBCT وإضافات كونسيرج اختيارية تبدأ من 700 دولار.', 'المميز الباقة الأوروبي premium european standard package hotels transfers add-ons', 'الباقات المميزة الأسعار');
      add('packages', 'tier-signature', 'باقة المستوى الأول — سيجنتشر', 'تجربة VIP متكاملة مع رعاية كونسيرج وعلاجية شاملة.', 'المستوى الأول سيجنتشر top tier signature vip gold premium', 'الباقات المستوى الأول');
      add('packages', 'comparison', 'مقارنة مستويات الباقات', 'مقارنة تفصيلية بين ما تتضمنه الباقات الأساسية والمميزة والمستوى الأول.', 'مقارنة مقارنه الفرق الباقات comparison compare packages', 'المقارنة الباقات');
      add('packages', 'turkey-rescue', 'برنامج إنقاذ حالات تركيا', 'إعادة تخطيط وإنقاذ الزراعات الفاشلة أو المعقدة في الخارج.', 'تركيا إنقاذ إعادة turkey rescue revision failed', 'تركيا الإنقاذ');
      add('packages', 'estimator', 'حاسبة التكلفة', 'احسب تكلفة علاجك حسب البلد والعلاج والفندق.', 'حاسبة التكلفة الأسعار اسعار تقدير estimator calculator cost prices', 'الأسعار الحاسبة');
      add('packages', 'savings', 'حاسبة التوفير', 'اكتشف مقدار توفيرك مقارنة بالعلاج في بلدك.', 'حاسبة التوفير وفر الأسعار savings calculator compare', 'الأسعار التوفير');
      add('packages', 'payment', 'الدفع والمراحل', 'جدول دفع واضح ومدفوعات آمنة على مراحل.', 'الدفع دفع عربون مراحل payment deposit milestone money', 'الدفع');

      add('journey', 'travel', 'السفر والخدمات اللوجستية', 'الرحلات الجوية والاستقبال من المطار والتأشيرات وتخطيط رحلتك إلى مصر.', 'السفر الطيران المطار التنقلات الفيزا travel flights airport transfer', 'السفر');
      add('journey', 'travel-addons', 'الفنادق والتنقلات وإضافات الكونسيرج', 'اختر مستوى الفندق والإضافات الاختيارية؛ الفندق والتنقلات متاحان من 700 دولار.', 'الفنادق الفندق التنقلات إضافات كونسيرج vip hotels hotel transfers add-ons packages', 'الفنادق التنقلات الكونسيرج');
      add('journey', 'curated-tours', 'جولات وتجارب مختارة', 'الأهرامات والأقصر ورحلات النيل والجولات الإرشادية حول علاجك.', 'الجولات جولات رحلات سياحة الأهرامات الأقصر النيل tours tour excursions pyramids luxor nile', 'الجولات السياحة');
      add('journey', 'discover-egypt', 'اكتشف مصر', 'استكشف مصر أثناء فترة التعافي عبر تجارب مختارة.', 'اكتشف مصر معالم سياحة رحلات جولات discover egypt tours', 'السياحة الجولات');
      add('journey', 'location', 'موقع العيادة', 'اعرف موقع عيادتنا في القاهرة/الجيزة مع الخريطة والاتجاهات.', 'الموقع العنوان الخريطة العيادة القاهرة الجيزة location map clinic', 'الموقع العيادة');
      add('journey', 'timeline', 'الجدول الزمني يوماً بيوم', 'جدول علاجك وتعافيك يوماً بيوم.', 'الجدول الزمني الأيام timeline days schedule', 'الرحلة الجدول');
      add('journey', 'recovery', 'التعافي — أسبوعاً بأسبوع', 'ما تتوقعه أثناء الشفاء بعد العلاج.', 'التعافي الشفاء أسابيع recovery healing weeks', 'التعافي');
      add('journey', 'risks', 'المخاطر والمضاعفات', 'معلومات صريحة حول مخاطر الزراعة والسلامة.', 'المخاطر المضاعفات السلامة risks complications', 'المخاطر');
      add('journey', 'journey', 'رحلة المريض', 'الخطوات من المراجعة الأولى حتى الابتسامة النهائية.', 'الرحلة الخطوات المراحل journey steps process', 'الرحلة');
      add('journey', 'why-egypt', 'لماذا مصر', 'لماذا يسافر المرضى إلى مصر للعلاج.', 'مصر لماذا السياحة السفر why egypt destination travel', 'مصر');

      add('science', 'science', 'العلم السريري', 'الأدلة والمعايير السريرية وراء علاجك.', 'العلم السريري الأدلة الأبحاث الزراعة science evidence research', 'العلم');
      add('science', 'warranty-truth', 'الضمان — ما ينتقل فعلياً', 'كيف تعمل ضمانات الزراعة وما تغطيه مستنداتك.', 'الضمان ضمان الضمانات warranty warranties guarantee manufacturer clinic lot number', 'الضمان الضمانات');
      add('science', 'guarantees', 'الضمانات والحقوق', 'ضمان كتابي ودعم طارئ وحقوق المريض.', 'الضمان الضمانات ضمان guarantees warranty refund protection rights', 'الضمان الضمانات');
      add('science', 'implant-passport', 'جواز الزرعة', 'توثيق الزرعة وأرقام التشغيلة والتحقق عبر رمز QR.', 'جواز الزرعة رقم التشغيلة ضمان implant passport lot qr warranty', 'الضمان الجواز');
      add('science', 'implant-systems', 'أنظمة الزراعة — شفافية كاملة', 'شرح أنظمة زراعة Straumann وNobel وOsstem.', 'أنظمة الزراعة ستراومان نوبل أوسستيم implant systems straumann nobel osstem', 'الزراعة');
      add('science', 'technology-stack', 'التقنيات المستخدمة', 'التصوير المقطعي CBCT والروبوتات والملاحة الديناميكية والأدلة الجراحية.', 'تقنيات CBCT روبوتات ملاحة جراحية technology stack cbct robotics', 'التقنيات');
      add('science', 'doctor-credentials', 'مؤهلات الطبيب', 'التراخيص والتسجيل بالنقابة والخبرة السريرية.', 'مؤهلات ترخيص نقابة خبرة الطبيب المؤسس doctor credentials license syndicate', 'الطبيب المؤسس');
      add('science', 'verify-us', 'تحقق منا — الاعتمادات', 'كيف تتحقق من التراخيص والاعتمادات والشهادات.', 'تحقق ترخيص اعتماد شهادات verify license accreditation', 'التحقق');
      add('science', 'brutal-truth', 'الحقيقة المرة عن الزراعات الرخيصة', 'لماذا تحمل الزراعات الرخيصة مخاطر إضافية.', 'الرخيصة الزراعات المخاطر cheap implant generic risk', 'الزراعة');
      add('science', 'cost-of-cheap', 'التكلفة الحقيقية للزرعة الرخيصة', 'فهم تكاليف الإصلاح والاستبدال.', 'التكلفة الرخيصة الإصلاح الاستبدال cost cheap failure replacement prices', 'الأسعار التكلفة');

      add('results', 'results', 'قبل وبعد — حالات سريرية', 'نتائج مرضى حقيقية وصور حالات سريرية.', 'النتائج قبل بعد صور حالات results before after gallery', 'النتائج');
      add('results', 'reviews', 'برنامج المرضى المؤسسين — التقييمات', 'تقييمات وشهادات المرضى المؤسسين.', 'التقييمات شهادات المرضى الثقة reviews testimonials founding', 'التقييمات');
      add('results', 'peace-of-mind', 'راحة البال', 'رعاية ومتابعة بعد عودتك إلى بلدك.', 'راحة البال المتابعة الرعاية peace of mind aftercare', 'المتابعة');

      add('faq', 'faq', 'الأسئلة الشائعة (FAQ)', 'إجابات حول الباقات والأسعار والضمان والسفر والجولات والعلاج.', 'الأسئلة الشائعة أسئلة شائعة أجوبة مساعدة faq frequently asked questions answers help', 'الأسئلة الشائعة faq');
      add('faq', 'faq', 'الأسعار والدفع — الأسئلة الشائعة', 'أسئلة حول الأسعار التأسيسية ومراحل الدفع والاسترداد.', 'الأسئلة الشائعة أسعار الأسعار الدفع التكلفة refund payment faq prices', 'الأسئلة الشائعة الأسعار');
      add('faq', 'faq', 'الضمان والضمانات — الأسئلة الشائعة', 'أسئلة حول الضمانات الكتابية والضمان.', 'الأسئلة الشائعة الضمان ضمان guarantees warranty faq', 'الأسئلة الشائعة الضمان');
      add('faq', 'faq', 'السفر والفنادق والجولات — الأسئلة الشائعة', 'أسئلة حول الفنادق والتنقلات والإضافات والجولات.', 'الأسئلة الشائعة السفر الفنادق الفندق الجولات التنقلات hotel tours transfers faq', 'الأسئلة الشائعة السفر الجولات');
    }

    globalIndex = entries.map(function(entry){
      var route = ROUTES[entry.routeKey] || ROUTES.home;
      var samePage = normalizePath(route) === currentPath;
      var anchor = entry.anchor ? (samePage ? '#' + entry.anchor : route + '#' + entry.anchor) : route;
      return {
        id: entry.anchor || '',
        title: entry.title,
        desc: entry.desc || '',
        routeLabel: ROUTE_LABELS[entry.routeKey] || '',
        anchor: anchor,
        keywords: normalizeText([entry.title, entry.desc, entry.kw, entry.tags].join(' ')),
        titleNorm: normalizeText(entry.title),
        tagsNorm: normalizeText(entry.tags || ''),
        descNorm: normalizeText(entry.desc || '')
      };
    });
  }

  function buildLocalIndex(){
    localIndex = [];
    // Manual friendly titles + keywords for current-page sections
    var meta = isAr ? {
      'packages': 'باقات العلاج والأسعار', 'founder': 'تعرف على المؤسس — د. عمر فتحي',
      'results': 'قبل وبعد — حالات سريرية', 'reviews': 'برنامج المرضى المؤسسين',
      'guarantees': 'الضمانات والضمان', 'faq': 'الأسئلة الشائعة',
      'consult': 'المراجعة السريرية المجانية', 'science': 'العلم السريري',
      'why-egypt': 'لماذا مصر', 'why-prices': 'لماذا أسعارنا', 'comparison': 'مقارنة الباقات',
      'team': 'فريق الأخصائيين', 'travel': 'السفر والخدمات اللوجستية',
      'travel-addons': 'الفنادق والتنقلات والإضافات', 'curated-tours': 'جولات وتجارب مختارة',
      'journey': 'رحلة المريض', 'timeline': 'الجدول الزمني', 'recovery': 'التعافي',
      'risks': 'المخاطر والمضاعفات', 'discover-egypt': 'اكتشف مصر', 'location': 'موقع العيادة',
      'trust': 'الاعتمادات والمعايير المهنية', 'trust-stats': 'إحصائيات الثقة',
      'implant-systems': 'أنظمة الزراعة', 'technology-stack': 'التقنيات',
      'warranty-truth': 'الضمان', 'implant-passport': 'جواز الزرعة',
      'doctor-credentials': 'مؤهلات الطبيب', 'verify-us': 'تحقق منا', 'cost-of-cheap': 'التكلفة الحقيقية'
    } : {
      'packages': 'Treatment Packages & Pricing', 'founder': 'Meet the Founder — Dr. Omar Fathi',
      'results': 'Before & After — Clinical Cases', 'reviews': 'Founding Patients Program',
      'guarantees': 'Guarantees & Warranty', 'faq': 'Frequently Asked Questions (FAQ)',
      'consult': 'Free Clinical Review', 'science': 'Clinical Science',
      'why-egypt': 'Why Egypt', 'why-prices': 'Why Our Prices', 'comparison': 'Compare Package Tiers',
      'team': 'Our Specialists', 'travel': 'Travel & Logistics', 'travel-addons': 'Hotels, Transfers & Concierge Add-Ons',
      'curated-tours': 'Curated Tours & Experiences', 'journey': 'Patient Journey', 'timeline': 'Day-by-Day Timeline',
      'recovery': 'Recovery — Week by Week', 'risks': 'Risks & Complications', 'discover-egypt': 'Discover Egypt',
      'location': 'Clinic Location', 'trust': 'Accreditations & Professional Standards',
      'trust-stats': 'Trust Statistics', 'implant-systems': 'Implant Systems — Full Transparency',
      'technology-stack': 'Technology Stack', 'warranty-truth': 'Warranty — What Actually Travels',
      'implant-passport': 'Implant Passport', 'doctor-credentials': 'Doctor Credentials',
      'verify-us': 'Verify Us — Credentials', 'cost-of-cheap': 'The Real Cost of a Cheap Implant'
    };
    var main = document.getElementById('main');
    if (!main) return;
    main.querySelectorAll('section[id]').forEach(function(sec){
      var id = sec.id;
      var heading = sec.querySelector('h2, h3.h2-as-h3');
      var title = meta[id] || (heading ? heading.textContent.trim() : id);
      var descEl = sec.querySelector('p');
      var desc = descEl ? descEl.textContent.replace(/\s+/g, ' ').trim().slice(0, 180) : '';
      var bodyText = (sec.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 1600);
      localIndex.push({
        id: id,
        title: title,
        desc: desc,
        routeLabel: '',
        anchor: '#' + id,
        keywords: normalizeText([title, desc, bodyText].join(' ')),
        titleNorm: normalizeText(title),
        tagsNorm: '',
        descNorm: normalizeText(desc)
      });
    });
  }

  function buildIndex(){
    buildGlobalIndex();
    buildLocalIndex();
    var seen = {};
    var merged = [];
    localIndex.concat(globalIndex).forEach(function(item){
      var key = item.anchor + '|' + item.title;
      if (seen[key]) return;
      seen[key] = true;
      merged.push(item);
    });
    searchIndex = merged;
  }

  /* ───── Search function ───── */
  function search(query){
    var q = normalizeText(query);
    if (!q || q.length < 2) return [];
    var terms = q.split(/\s+/).filter(function(t){ return t.length > 0; });
    if (!terms.length) return [];

    var results = [];
    searchIndex.forEach(function(item){
      var score = 0;
      var matchedTerms = 0;
      terms.forEach(function(term){
        var termScore = 0;
        if (item.titleNorm.indexOf(term) !== -1) termScore += 10;
        if (item.tagsNorm.indexOf(term) !== -1) termScore += 4;
        if (item.descNorm.indexOf(term) !== -1) termScore += 3;
        var idx = item.keywords.indexOf(term);
        if (idx !== -1) {
          termScore += 1;
          var count = item.keywords.split(term).length - 1;
          termScore += Math.min(count, 4);
        }
        if (termScore > 0) {
          matchedTerms++;
          score += termScore;
        }
      });
      if (score > 0) {
        if (matchedTerms === terms.length) score += 6;
        if (item.anchor.charAt(0) === '#') score += 2;
        results.push({ item: item, score: score });
      }
    });

    results.sort(function(a,b){
      if (b.score !== a.score) return b.score - a.score;
      if (a.item.anchor.charAt(0) === '#' && b.item.anchor.charAt(0) !== '#') return -1;
      if (b.item.anchor.charAt(0) === '#' && a.item.anchor.charAt(0) !== '#') return 1;
      return a.item.title.length - b.item.title.length;
    });
    // De-duplicate identical title+anchor pairs
    var out = [];
    var used = {};
    results.forEach(function(r){
      var k = r.item.anchor + '|' + r.item.title;
      if (used[k]) return;
      used[k] = true;
      out.push(r);
    });
    return out.slice(0, 8);
  }

  /* ───── Safe highlight helpers ───── */
  function safeAnchor(anchor){
    if(typeof anchor !== 'string') return '';
    if(/^#[A-Za-z0-9_-]+$/.test(anchor)) return anchor;
    if(/^\/(?!\/)[A-Za-z0-9_\-./]*(?:#[A-Za-z0-9_-]+)?$/.test(anchor)) return anchor;
    return '';
  }

  function escapeRegExp(value){
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function appendHighlighted(parent, text, query){
    text = String(text == null ? '' : text);
    var rawTerms = String(query || '').trim().split(/\s+/).filter(function(t){ return t.length > 1; });
    if(!rawTerms.length){
      parent.appendChild(document.createTextNode(text));
      return;
    }
    var pattern = rawTerms.map(escapeRegExp).join('|');
    var re = new RegExp('(' + pattern + ')', 'gi');
    var last = 0;
    var match;
    var found = false;
    while((match = re.exec(text)) !== null){
      found = true;
      if(match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      var mark = document.createElement('mark');
      mark.textContent = match[0];
      parent.appendChild(mark);
      last = match.index + match[0].length;
      if(match[0].length === 0) re.lastIndex++;
    }
    if(!found){
      parent.appendChild(document.createTextNode(text));
      return;
    }
    if(last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  /* ───── Render results ───── */
  var modal = document.getElementById('searchModal');
  var input = document.getElementById('searchModalInput');
  var resultsEl = document.getElementById('searchModalResults');
  var clearBtn = document.getElementById('searchModalClear') || document.querySelector('[data-search-clear]');
  var searchReturnFocus = null;
  var activeIndex = 0;
  var currentResults = [];
  var labels = isAr ? {
    startStrong: 'ابدأ الكتابة…',
    startHint: 'ابحث عن: الباقات، الأسعار، النتائج، المؤسس، الضمان، الأسئلة الشائعة، الجولات، الموقع — أي شيء.',
    emptyStrong: 'لا توجد نتائج',
    emptyHint: 'جرّب: "الباقات"، "الأسعار"، "المؤسس"، "الضمان"، "الجولات"، "FAQ"',
    jump: 'انتقل إلى القسم ←',
    jumpPage: 'افتح الصفحة ←'
  } : {
    startStrong: 'Start typing…',
    startHint: 'Search: packages, prices, results, founder, warranty, FAQ, tours, location — anything.',
    emptyStrong: 'No results found',
    emptyHint: 'Try: "packages", "prices", "founder", "warranty", "tours", "FAQ"',
    jump: 'Jump to section →',
    jumpPage: 'Open page →'
  };

  function updateClearButton(){
    if(!clearBtn || !input) return;
    var hasText = input.value.length > 0;
    clearBtn.hidden = !hasText;
    clearBtn.classList.toggle('is-visible', hasText);
  }

  function renderResults(query){
    currentResults = search(query);
    activeIndex = 0;
    updateClearButton();

    if(!query || normalizeText(query).length < 2){
      resultsEl.replaceChildren();
      var hint = document.createElement('div');
      hint.className = 'search-empty';
      var hintStrong = document.createElement('strong');
      hintStrong.textContent = labels.startStrong;
      hint.appendChild(hintStrong);
      hint.appendChild(document.createTextNode(labels.startHint));
      resultsEl.appendChild(hint);
      return;
    }

    if(currentResults.length === 0){
      resultsEl.replaceChildren();
      var empty = document.createElement('div');
      empty.className = 'search-empty';
      var emptyStrong = document.createElement('strong');
      emptyStrong.textContent = labels.emptyStrong;
      empty.appendChild(emptyStrong);
      empty.appendChild(document.createTextNode(labels.emptyHint));
      resultsEl.appendChild(empty);
      return;
    }

    var frag = document.createDocumentFragment();
    currentResults.forEach(function(r, i){
      var href = safeAnchor(r.item && r.item.anchor);
      if(!href) return;
      var a = document.createElement('a');
      a.setAttribute('href', href);
      a.className = 'search-result-item' + (i === 0 ? ' active' : '');
      a.setAttribute('data-index', String(i));
      var strong = document.createElement('strong');
      appendHighlighted(strong, r.item.title, query);
      var span = document.createElement('span');
      var metaParts = [];
      if (r.item.routeLabel) metaParts.push(r.item.routeLabel);
      if (r.item.desc) metaParts.push(r.item.desc);
      metaParts.push(href.charAt(0) === '#' ? labels.jump : labels.jumpPage);
      span.textContent = metaParts.join(' · ');
      a.appendChild(strong);
      a.appendChild(span);
      frag.appendChild(a);
    });
    resultsEl.replaceChildren(frag);
  }


  function openSearch(){
    if(!modal) return;
    var activeElement = document.activeElement;
    searchReturnFocus = activeElement && activeElement.id === 'mobileSearchBtn'
      ? document.getElementById('menuBtn') || document.getElementById('searchTrigger')
      : activeElement && activeElement !== document.body ? activeElement : document.getElementById('searchTrigger');
    buildIndex();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    setTimeout(function(){ if(input){ input.focus(); input.select(); } }, 100);
    renderResults(input ? input.value : '');
  }
  function closeSearch(){
    if(!modal) return;
    var focusTarget = searchReturnFocus;
    searchReturnFocus = null;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    if(input) input.value = '';
    updateClearButton();
    if(focusTarget && focusTarget.isConnected && focusTarget.getClientRects().length) focusTarget.focus();
  }

  /* ───── Keyboard nav ───── */
  function moveActive(delta){
    if(currentResults.length === 0) return;
    activeIndex = (activeIndex + delta + currentResults.length) % currentResults.length;
    var items = resultsEl.querySelectorAll('.search-result-item');
    items.forEach(function(el, i){
      el.classList.toggle('active', i === activeIndex);
    });
    var active = items[activeIndex];
    if(active) active.scrollIntoView({ block:'nearest', behavior:'smooth' });
  }

  function pathOfHref(href){
    var match = String(href || '').match(/^([^#]*)(#.*)?$/);
    return normalizePath((match && match[1]) || '/');
  }

  function scrollToLocalHash(hash){
    var el = document.getElementById(hash.slice(1));
    if(!el) return;
    var details = el.closest('details');
    if(details) details.open = true;
    var secDetails = el.querySelector && el.querySelector('details');
    if(secDetails) secDetails.open = true;
    var headerH = (document.querySelector('.site-header') || {}).offsetHeight || 0;
    var y = el.getBoundingClientRect().top + window.pageYOffset - headerH - 20;
    window.scrollTo({ top: Math.max(0, y), behavior:'smooth' });
  }

  function jumpToActive(){
    if(currentResults.length === 0) return;
    var target = safeAnchor(currentResults[activeIndex] && currentResults[activeIndex].item && currentResults[activeIndex].item.anchor);
    if(!target) return;
    closeSearch();
    setTimeout(function(){
      if(target.charAt(0) === '#'){
        scrollToLocalHash(target);
        return;
      }
      var hashIndex = target.indexOf('#');
      var targetPath = hashIndex === -1 ? target : target.slice(0, hashIndex);
      var hash = hashIndex === -1 ? '' : target.slice(hashIndex);
      if(normalizePath(targetPath) === currentPath){
        if(hash) scrollToLocalHash(hash);
        return;
      }
      try {
        if(hash) sessionStorage.setItem('nscSearchJump', JSON.stringify({ path: normalizePath(targetPath), hash: hash }));
      } catch (e) {}
      window.location.assign(target);
    }, 150);
  }

  function restorePendingJump(){
    var raw = null;
    try { raw = sessionStorage.getItem('nscSearchJump'); } catch (e) {}
    if(!raw) return;
    try { sessionStorage.removeItem('nscSearchJump'); } catch (e) {}
    var data;
    try { data = JSON.parse(raw); } catch (e) { return; }
    if(!data || data.path !== currentPath || !data.hash) return;
    var target = document.getElementById(String(data.hash).replace(/^#/, ''));
    if(!target) return;
    var details = target.closest('details');
    if(details) details.open = true;
    setTimeout(function(){ scrollToLocalHash(data.hash); }, 350);
  }

  /* ───── Attach events ───── */
  var trigger = document.getElementById('searchTrigger');
  if(trigger){
    trigger.addEventListener('click', openSearch);
  }

  // Mobile search button
  var mobileSearchBtn = document.getElementById('mobileSearchBtn');
  if(mobileSearchBtn){
    mobileSearchBtn.addEventListener('click', function(){
      openSearch();
      var menu = document.getElementById('mobileMenu');
      var btn = document.getElementById('menuBtn');
      if(menu) menu.classList.remove('open');
      if(btn) btn.classList.remove('open');
    });
  }

  if(modal){
    document.querySelectorAll('[data-search-close]').forEach(function(el){
      el.addEventListener('click', closeSearch);
    });
    modal.addEventListener('click', function(e){
      if(e.target === modal || (e.target.closest && e.target.closest('[data-search-close]'))) closeSearch();
    });

    document.addEventListener('keydown', function(e){
      // ⌘K / Ctrl+K to open
      if((e.metaKey || e.ctrlKey) && e.key === 'k'){
        e.preventDefault();
        if(modal.classList.contains('open')) closeSearch();
        else openSearch();
        return;
      }
      if(!modal.classList.contains('open')) return;

      if(e.key === 'Escape'){ e.preventDefault(); closeSearch(); }
      if(e.key === 'ArrowDown'){ e.preventDefault(); moveActive(1); }
      if(e.key === 'ArrowUp'){ e.preventDefault(); moveActive(-1); }
      if(e.key === 'Enter'){ e.preventDefault(); jumpToActive(); }
    });

    if(input){
      input.addEventListener('input', function(){
        renderResults(this.value);
      });
    }
    if(clearBtn){
      clearBtn.addEventListener('click', function(e){
        e.preventDefault();
        if(!input) return;
        input.value = '';
        renderResults('');
        input.focus();
      });
    }

    if(resultsEl) resultsEl.addEventListener('click', function(e){
      var item = e.target.closest('.search-result-item');
      if(!item) return;
      e.preventDefault();
      var idx = parseInt(item.dataset.index || '0', 10);
      activeIndex = idx;
      jumpToActive();
    });
  }

  restorePendingJump();
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [darkModeScript] */
try {
(function(){
  var toggles = document.querySelectorAll('#darkModeToggle, #mobileDarkModeToggle');
  if(toggles.length === 0) return;
  var isDark = false;
  try { isDark = localStorage.getItem('nileDarkMode') === 'true'; } catch (e) {}
  document.documentElement.classList.toggle('dark-mode', isDark);
  toggles.forEach(function(btn) { btn.setAttribute('aria-pressed', String(isDark)); });
  toggles.forEach(function(btn) {
    btn.addEventListener('click', function(){
      var dark = document.documentElement.classList.toggle('dark-mode');
      try { localStorage.setItem('nileDarkMode', dark ? 'true' : 'false'); } catch (e) {}
      toggles.forEach(function(toggle) { toggle.setAttribute('aria-pressed', String(dark)); });
    });
  });
})();
} catch (e) { console.warn('[NSC:darkModeScript]', e); }

/* [inline] */
try {
(function(){
  'use strict';
  function centerMapOnMobile(){
    if (window.innerWidth > 767) return;
    var wrap = document.querySelector('.world-map-wrap');
    if (!wrap) return;
    // Center on Egypt (hub at 55% of SVG)
    var maxScroll = wrap.scrollWidth - wrap.clientWidth;
    if (maxScroll <= 0) return;
    // Egypt is at ~50% of SVG width after viewBox change
    var targetScroll = maxScroll * 0.5;
    wrap.scrollLeft = targetScroll;
  }
  // Center on load (after layout settles)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function(){ setTimeout(centerMapOnMobile, 100); });
  } else {
    setTimeout(centerMapOnMobile, 100);
  }
  // Re-center on resize (debounced)
  var resizeTimer;
  window.addEventListener('resize', function(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(centerMapOnMobile, 200);
  }, { passive: true });
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [inline] */
try {
(function(){
  'use strict';

  function updateClocks(){
    var clocks = document.querySelectorAll('.map-stat-time[data-tz]');
    var now = new Date();
    clocks.forEach(function(el){
      try {
        var tz = el.getAttribute('data-tz');
        var time = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }).format(now);
        el.textContent = time;
      } catch (e) {
        el.textContent = '—';
      }
    });
  }

  // First render
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateClocks);
  } else {
    updateClocks();
  }

  // Update every 15 seconds (accurate enough for minute display)
  setInterval(updateClocks, 15000);
})();
} catch (e) { console.warn('[NSC:inline]', e); }

/* [dynamicUIScript] */
try {
(function() {
  'use strict';

  // 2. Dynamic Header & Dock Theming (scroll-synced to the section actually under each glass bar)
  var header = document.getElementById('header') || document.querySelector('.site-header');
  var dock = document.getElementById('appleDock');
  var darkBandSelector = '.hero, .route-hero-banner, .bg-nile-blue, .bg-nile-blue-dark, #price-anchor, #top-tier, #turkey-rescue, #science, #consult, #estimator, #savings, #discover-egypt, #legal, #guarantees, #academic, #bone-graft';
  var themeBands = Array.prototype.slice.call(document.querySelectorAll('section, footer')).filter(function (el) {
    return el.matches && el.matches(darkBandSelector);
  });

  if ((header || dock) && themeBands.length) {
    var lastHeaderDark = null;
    var lastDockDark = null;
    var themeSyncFrame = false;

    var isPointOverDarkBand = function (y) {
      var x = window.innerWidth / 2;
      for (var i = 0; i < themeBands.length; i++) {
        var el = themeBands[i];
        var rect = el.getBoundingClientRect();
        if (rect.width >= window.innerWidth * 0.8 && rect.height > 0 && rect.top <= y && rect.bottom >= y && rect.left <= x && rect.right >= x) {
          return true;
        }
      }
      return false;
    };

    var applyTheme = function (el, isDark, previous) {
      if (isDark === previous) return previous;
      el.classList.toggle('theme-dark', isDark);
      el.classList.toggle('theme-light', !isDark);
      return isDark;
    };

    var syncGlassThemes = function () {
      themeSyncFrame = false;
      if (header) {
        var hr = header.getBoundingClientRect();
        var headerDark = isPointOverDarkBand(hr.top + Math.min(hr.height / 2, Math.max(8, hr.height - 2)));
        lastHeaderDark = applyTheme(header, headerDark, lastHeaderDark);
      }
      if (dock) {
        var dr = dock.getBoundingClientRect();
        var dockDark = isPointOverDarkBand(dr.top + dr.height / 2);
        lastDockDark = applyTheme(dock, dockDark, lastDockDark);
      }
    };

    var requestThemeSync = function () {
      if (themeSyncFrame) return;
      themeSyncFrame = true;
      window.requestAnimationFrame(syncGlassThemes);
    };

    syncGlassThemes();
    window.addEventListener('scroll', requestThemeSync, { passive: true });
    window.addEventListener('resize', requestThemeSync, { passive: true });
    window.addEventListener('load', requestThemeSync);
    window.addEventListener('pageshow', requestThemeSync);
    window.addEventListener('orientationchange', function () { setTimeout(requestThemeSync, 120); });
  }

  // 3. Header desktop nav active state on Home (dock active state is route-based, set in shared engine)
  var homePath = window.location.pathname.replace(/index\.html$/i, '').replace(/\/+$/, '') || '/';
  var isHomePage = homePath === '/' || homePath === '/ar';

  if (isHomePage) {
    var headerItems = document.querySelectorAll('.header-nav-link');
    var homeSections = document.querySelectorAll('main [data-nav-section]');

    function setHomeActive(target) {
      var activeTarget = target || 'main';
      var headerTarget = activeTarget === 'implant-systems' || activeTarget === 'guarantees' ? 'science' : activeTarget;

      headerItems.forEach(function(item) {
        var path = new URL(item.href, window.location.href).pathname.replace(/^\/ar(?=\/)/, '').replace(/\/+$/, '') || '/';
        var itemTarget = path === '/' ? 'main' : path.split('/').pop();
        if (itemTarget === headerTarget) item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
      });
    }

    setHomeActive('main');
    if ('IntersectionObserver' in window && homeSections.length) {
      var homeSectionsInView = new Set();
      var homeNavObserver;

      function observeHomeSections() {
        if (homeNavObserver) homeNavObserver.disconnect();
        homeSectionsInView.clear();
        var inset = Math.round(window.innerHeight * 0.46);
        homeNavObserver = new IntersectionObserver(function(entries) {
          entries.forEach(function(entry) {
            if (entry.isIntersecting) homeSectionsInView.add(entry.target);
            else homeSectionsInView.delete(entry.target);
          });

          var activeSection = null;
          var marker = window.innerHeight / 2;
          homeSectionsInView.forEach(function(section) {
            var rect = section.getBoundingClientRect();
            if (rect.top <= marker && rect.bottom >= marker) activeSection = section;
          });
          setHomeActive(activeSection ? activeSection.getAttribute('data-nav-section') : 'main');
        }, { rootMargin: '-' + inset + 'px 0px -' + inset + 'px 0px', threshold: 0 });

        homeSections.forEach(function(section) { homeNavObserver.observe(section); });
      }

      observeHomeSections();
      window.addEventListener('resize', observeHomeSections, { passive: true });
    }
  }
})();
} catch (e) { console.warn('[NSC:dynamicUIScript]', e); }

/* [svgPerformanceFix] */
try {
(function(){
      var mapWrap = document.querySelector('.world-map-wrap');
      if(!mapWrap) return;
      var svg = mapWrap.querySelector('svg');
      if(!svg) return;

      var observer = new IntersectionObserver(function(entries){
        entries.forEach(function(entry){
          if(entry.isIntersecting){
            if(svg.unpauseAnimations) svg.unpauseAnimations();
          } else {
            if(svg.pauseAnimations) svg.pauseAnimations();
          }
        });
      }, { threshold: 0 });
      observer.observe(mapWrap);
    })();
} catch (e) { console.warn('[NSC:svgPerformanceFix]', e); }

/* [travelCarouselJS] */
try {
(function () {
  var root = document.getElementById('travel-addons');
  if (!root) return;
  var isRtl = document.documentElement.dir === 'rtl';
  var isAr = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
  var tracks = root.querySelectorAll('.space-y-4');
  tracks.forEach(function (track) {
    if (track.parentElement && track.parentElement.classList.contains('ta-carousel-shell')) return;
    var cards = Array.prototype.filter.call(track.children, function (el) {
      return el.classList && el.classList.contains('card');
    });
    if (cards.length < 2) return;
    track.classList.add('ta-track', 'ta-count-' + cards.length);

    var shell = document.createElement('div');
    shell.className = 'ta-carousel-shell';
    track.parentNode.insertBefore(shell, track);
    shell.appendChild(track);

    var nav = document.createElement('div');
    nav.className = 'ta-carousel-nav';

    var dotsWrap = document.createElement('div');
    dotsWrap.className = 'ta-dots';
    var dots = cards.map(function (_, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'ta-dot' + (i === 0 ? ' is-active' : '');
      d.setAttribute('aria-label', (isAr ? '\u062e\u064a\u0627\u0631 ' : 'Option ') + (i + 1));
      d.addEventListener('click', function () {
        var tr = track.getBoundingClientRect();
        var cr = cards[i].getBoundingClientRect();
        var offset = isRtl ? (cr.right - tr.right) : (cr.left - tr.left);
        track.scrollBy({ left: offset, behavior: 'smooth' });
      });
      dotsWrap.appendChild(d);
      return d;
    });

    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        var tr = track.getBoundingClientRect();
        var best = 0;
        var bestDist = Infinity;
        cards.forEach(function (c, i) {
          var cr = c.getBoundingClientRect();
          var dist = Math.abs(isRtl ? (cr.right - tr.right) : (cr.left - tr.left));
          if (dist < bestDist) { bestDist = dist; best = i; }
        });
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === best); });
        ticking = false;
      });
    }, { passive: true });

    function updateNav() {
      var overflow = track.scrollWidth > track.clientWidth + 8;
      nav.style.display = overflow ? 'flex' : 'none';
      nav.setAttribute('aria-hidden', overflow ? 'false' : 'true');
    }
    nav.appendChild(dotsWrap);
    shell.appendChild(nav);
    updateNav();
    window.addEventListener('resize', updateNav);
    window.addEventListener('orientationchange', function(){ setTimeout(updateNav, 120); });
  });
})();
} catch (e) { console.warn('[NSC:travelCarouselJS]', e); }

/* [dynamicOfferDate] */
try {
(function(){
  try {
    var now = new Date();
    var end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    var daysLeft = Math.ceil((end.getTime() - now.getTime()) / 86400000);
    if (daysLeft < 10) {
      end = new Date(now.getFullYear(), now.getMonth() + 2, 0);
    }
    var next = new Date(end.getFullYear(), end.getMonth() + 1, 1);
    var enLong = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    var enShort = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var arMonths = ['\u064a\u0646\u0627\u064a\u0631','\u0641\u0628\u0631\u0627\u064a\u0631','\u0645\u0627\u0631\u0633','\u0623\u0628\u0631\u064a\u0644','\u0645\u0627\u064a\u0648','\u064a\u0648\u0646\u064a\u0648','\u064a\u0648\u0644\u064a\u0648','\u0623\u063a\u0633\u0637\u0633','\u0633\u0628\u062a\u0645\u0628\u0631','\u0623\u0643\u062a\u0648\u0628\u0631','\u0646\u0648\u0641\u0645\u0628\u0631','\u062f\u064a\u0633\u0645\u0628\u0631'];
    var isAr = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
    var endTxt = isAr
      ? end.getDate() + ' ' + arMonths[end.getMonth()] + ' ' + end.getFullYear()
      : end.getDate() + ' ' + enLong[end.getMonth()] + ' ' + end.getFullYear();
    var endShortTxt = isAr
      ? endTxt
      : end.getDate() + ' ' + enShort[end.getMonth()] + ' ' + end.getFullYear();
    var nextTxt = isAr
      ? arMonths[next.getMonth()] + ' ' + next.getFullYear()
      : enLong[next.getMonth()] + ' ' + next.getFullYear();
    document.querySelectorAll('.js-offer-end').forEach(function(el){ el.textContent = endTxt; });
    document.querySelectorAll('.js-offer-end-short').forEach(function(el){ el.textContent = endShortTxt; });
    document.querySelectorAll('.js-offer-next').forEach(function(el){ el.textContent = nextTxt; });
    document.querySelectorAll('.js-offer-year').forEach(function(el){ el.textContent = String(end.getFullYear()); });
    document.querySelectorAll('.js-year, .js-copyright-year').forEach(function(el){ el.textContent = String(new Date().getFullYear()); });
  } catch (e) {}
})();
} catch (e) { console.warn('[NSC:dynamicOfferDate]', e); }
/* [faqFilterAndSearch] */
try {
(function(){
  var input = document.getElementById('faqSearch');
  var pills = document.querySelectorAll('.faq-cat-pill');
  var items = document.querySelectorAll('#faq details');
  if (!input && !pills.length) return;
  var activeCat = 'all';
  function applyFaqFilter(){
    var q = (input ? input.value : '').trim().toLowerCase();
    items.forEach(function(d){
      var txt = (d.textContent || '').toLowerCase();
      var cat = d.getAttribute('data-faq-cat') || 'all';
      var matchCat = (activeCat === 'all' || cat === activeCat);
      var matchQ = (!q || txt.indexOf(q) !== -1);
      d.style.display = (matchCat && matchQ) ? '' : 'none';
    });
  }
  if (input) input.addEventListener('input', applyFaqFilter);
  pills.forEach(function(p){
    p.addEventListener('click', function(){
      pills.forEach(function(b){ b.classList.remove('active'); });
      p.classList.add('active');
      activeCat = p.getAttribute('data-cat') || 'all';
      applyFaqFilter();
    });
  });
})();
} catch (e) { console.warn('[NSC:faqFilter]', e); }

/* [nscOneShotScrollReveal] */
try {
  (function () {
    var root = document.documentElement;
    var motionPreference = window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)');
    var main = document.querySelector('main');
    if (!motionPreference || !motionPreference.matches || !main || !window.IntersectionObserver) return;

    var candidates = Array.prototype.slice.call(main.querySelectorAll(
      '.reveal, .reveal-item, .reveal-stagger > *, .stagger > *, .card'
    ));
    var candidateSet = new Set(candidates);

    function isExcluded(element) {
      if (element.closest('header.site-header, #appleDock, .apple-dock, .hero, .hero-trust-strip, .route-hero-banner, footer, .sticky-mobile, .sticky-footer, .sticky-cta-desktop, .quick-bar, [data-sticky-footer], [data-ba-slider]')) return true;
      var ancestor = element;
      while (ancestor && ancestor !== main) {
        var ancestorPosition = window.getComputedStyle(ancestor).position;
        if (ancestorPosition === 'fixed' || ancestorPosition === 'sticky') return true;
        if (ancestor.hasAttribute('data-ba-slider')) return true;
        if (ancestor.classList) {
          for (var i = 0; i < ancestor.classList.length; i++) {
            if (/^ba-/i.test(ancestor.classList[i])) return true;
          }
        }
        ancestor = ancestor.parentElement;
      }
      return false;
    }

    var targets = candidates.filter(function (element) {
      return !isExcluded(element);
    }).filter(function (element) {
      var ancestor = element.parentElement;
      while (ancestor && ancestor !== main) {
        if (candidateSet.has(ancestor)) return false;
        ancestor = ancestor.parentElement;
      }
      return true;
    });
    if (!targets.length) return;

    var rows = [];
    targets.forEach(function (element) {
      var rect = element.getBoundingClientRect();
      var row = null;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i].parent === element.parentElement && Math.abs(rows[i].top - rect.top) <= 12) {
          row = rows[i];
          break;
        }
      }
      if (!row) {
        row = { parent: element.parentElement, top: rect.top, index: 0 };
        rows.push(row);
      }
      element.style.setProperty('--ns-reveal-delay', Math.min(row.index * 70, 280) + 'ms');
      row.index++;
    });

    function isInViewport(element) {
      var rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
    }

    var pending = [];
    targets.forEach(function (element) {
      element.classList.add('ns-reveal-target');
      if (isInViewport(element)) {
        element.classList.add('ns-reveal-visible');
      } else {
        element.classList.add('ns-reveal-pending');
        pending.push(element);
      }
    });
    root.classList.add('ns-reveal-ready');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('ns-reveal-pending');
        entry.target.classList.add('ns-reveal-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    pending.forEach(function (element) { observer.observe(element); });

    function revealEverything() {
      window.clearTimeout(safetyTimer);
      observer.disconnect();
      pending.forEach(function (element) {
        element.classList.remove('ns-reveal-pending');
        element.classList.add('ns-reveal-visible');
      });
      pending.length = 0;
    }

    var safetyTimer = window.setTimeout(revealEverything, 12000);
    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      root.classList.remove('ns-reveal-ready');
      revealEverything();
    });
    if (motionPreference.addEventListener) {
      motionPreference.addEventListener('change', function (event) {
        if (event.matches) return;
        root.classList.remove('ns-reveal-ready');
        revealEverything();
      });
    }
  })();
} catch (e) { console.warn('[NSC:oneShotScrollReveal]', e); }
