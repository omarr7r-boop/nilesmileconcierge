/* --- Block 1 --- */
(function(){
  const co = document.getElementById('estCountry');
  const tr = document.getElementById('estTreatment');
  const ad = document.getElementById('estAddon');
  const ho = document.getElementById('estHotel');
  const out = document.getElementById('estPrice');
  const brk = document.getElementById('estBreakdown');
  if(!co || !tr || !ad || !out) return;

  function fmt(n){ return Math.round(n).toLocaleString('en-US') + ' ريال'; }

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
      if(brk) brk.innerHTML = '';
      return;
    }

    const flightCost = c * (visits || 1);
    const base = t + a + h + flightCost;
    const low  = Math.round(base * 0.95);
    const high = Math.round(base * 1.10);

    out.textContent = fmt(low) + ' – ' + fmt(high);

    if(brk){
      let b = '';
      b += '<div>العلاج الطبي السريري: ' + fmt(t) + '</div>';
      if(h > 0) b += '<div>الإقامة الفندقية (10 ليالٍ): ' + fmt(h) + '</div>';
      if(a > 0) b += '<div>خدمات الكونسيرج والرعاية: ' + fmt(a) + '</div>';
      if(flightCost > 0) b += '<div>تذاكر الطيران التقديرية: ' + fmt(flightCost) + ' (' + (visits||1) + ' رحلة' + ')</div>';
      brk.innerHTML = b;
    }
  }

  co.addEventListener('change', update);
  tr.addEventListener('change', update);
  ad.addEventListener('change', update);
  if(ho) ho.addEventListener('change', update);
})();

/* --- Block 2 --- */
(function(){
  var data = {
    single:     { SA:9000,   AE:10000, KW:9500,  QA:10500, OM_BH:8500,  US_UK:19000, Nile:3370 },
    overdenture:{ SA:38000,  AE:42000, KW:40000, QA:43000, OM_BH:35000, US_UK:45000, Nile:16800 },
    allon4:     { SA:75000,  AE:85000, KW:80000, QA:90000, OM_BH:70000, US_UK:95000, Nile:24300 },
    allon6:     { SA:95000,  AE:110000,KW:100000,QA:115000,OM_BH:90000, US_UK:120000,Nile:30000 },
    fullmouth:  { SA:160000, AE:190000,KW:175000,QA:200000,OM_BH:150000,US_UK:220000,Nile:43000 },
    zygomatic:  { SA:140000, AE:160000,KW:150000,QA:170000,OM_BH:135000,US_UK:190000,Nile:74600 }
  };
  
  var co = document.getElementById('savCountry');
  var tr = document.getElementById('savTreatment');
  var ho = document.getElementById('savHotel');
  var outHome = document.getElementById('savHome');
  var outNile = document.getElementById('savNile');
  var outDiff = document.getElementById('savDiff');
  var outPct = document.getElementById('savPct');
  if(!co || !tr || !outHome) return;

  function fmt(n){ return Math.round(n).toLocaleString('en-US') + ' ريال'; }

  function update(){
    var c = co.value, t = tr.value;
    var hotelCost = ho ? (parseFloat(ho.value) || 0) : 0;
    var homePrice = data[t][c];
    var nilePrice = data[t].Nile + hotelCost;
    var savings = homePrice - nilePrice;
    var pct = Math.round((savings / homePrice) * 100);

    outHome.textContent = fmt(homePrice);
    outNile.textContent = fmt(nilePrice) + (hotelCost > 0 ? ' (شامل الفندق)' : '');
    outDiff.textContent = fmt(savings);
    outPct.textContent = 'توفر ' + pct + '% — وفر حقيقي وكبير في جيبك، مع نفس الجودة والضمان السويسري.';
  }

  co.addEventListener('change', update);
  tr.addEventListener('change', update);
  if(ho) ho.addEventListener('change', update);
  update();
})();

/* --- Block 3 --- */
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

/* --- Block 4 --- */
(function(){
  var form = document.getElementById('leadForm');
  if(!form) return;
  var steps = form.querySelectorAll('.form-step');
  var dots = form.querySelectorAll('.form-step-dot');
  var current = 1;
  var uploadedFile = null;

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

  form.querySelectorAll('.form-next').forEach(function(btn){
    btn.addEventListener('click', function(){
      // Validate current step
      var step = form.querySelector('.form-step[data-step="' + current + '"]');
      var required = step.querySelectorAll('[required]');
      var valid = true;
      required.forEach(function(f){
        if(!f.value.trim()){ valid = false; f.style.borderColor = '#C85A5A'; }
        else { f.style.borderColor = ''; }
      });
      if(!valid) return;
      if(current < 3) showStep(current + 1);
    });
  });

  form.querySelectorAll('.form-prev').forEach(function(btn){
    btn.addEventListener('click', function(){
      if(current > 1) showStep(current - 1);
    });
  });

  // Submit
  form.addEventListener('submit', function(e){
    e.preventDefault();
    if(form.dataset.submitting === '1') return;
    form.dataset.submitting = '1';

    // Loading state
    var submitBtn = form.querySelector('button[type="submit"]');
    var originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
    if(submitBtn){
      submitBtn.disabled = true;
      submitBtn.innerHTML = '⏳ جارٍ الإرسال…';
    }
    form.classList.add('form-loading');

    var country = (document.getElementById('formCountry')||{}).value || '';
    var treatment = (document.getElementById('formTreatment')||{}).value || '';
    var name = (document.getElementById('formName')||{}).value || '';
    var email = (document.getElementById('formEmail')||{}).value || '';
    var phone = (document.getElementById('formPhone')||{}).value || '';

    // Email validation
    if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      form.dataset.submitting = '';
      if(submitBtn){ submitBtn.disabled = false; submitBtn.innerHTML = originalBtnHTML; }
      form.classList.remove('form-loading');
      return;
    }

    var msg = 'مرحباً نايل سمايل، حاب أحصل على تقييم سريري مجاني وخطة علاجية لأسناني.\n\nالاسم الكريم: ' + name + '\nالدولة: ' + country + '\nالعلاج المطلوب: ' + treatment + '\nالإيميل: ' + email + '\nرقم الجوال: ' + phone;

    try {
      var leads = JSON.parse(localStorage.getItem('nile_leads') || '[]');
      var THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
      leads = leads.filter(function(l){ return Date.now() - l.timestamp < THIRTY_DAYS; });
      leads.push({ name:name, email:email, phone:phone, country:country, treatment:treatment, hasXray: !!uploadedFile, timestamp: Date.now(), source:'consult_form_v2' });
      localStorage.setItem('nile_leads', JSON.stringify(leads));
    } catch(err) {}

    var wa = document.createElement('a');
    wa.href = 'https://wa.me/201503308333?text=' + encodeURIComponent(msg);
    wa.target = '_blank'; wa.rel = 'noopener'; wa.style.display = 'none';
    document.body.appendChild(wa); wa.click();
    setTimeout(function(){ document.body.removeChild(wa); }, 100);

    if(typeof gtag === 'function'){
      gtag('event', 'lead_form_submit_v2', { country: country, treatment: treatment, has_xray: !!uploadedFile });
    }

    // Success state
    form.classList.remove('form-loading');
    form.innerHTML = '<div style="background:rgba(174,145,100,.1);border:1px solid rgba(174,145,100,.4);padding:2rem;border-radius:4px;text-align:center"><div style="width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,#AE9164,#E8C88A);display:flex;align-items:center;justify-content:center;margin:0 auto 1.25rem"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1F2A36" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></div><h3 style="color:#E8C88A;font-family:Playfair Display,serif;font-size:1.5rem;margin-bottom:.75rem">شكراً لتواصلك معنا</h3><p style="color:#F6F3EE;font-size:.95rem;line-height:1.7">سيقوم استشاري زراعة الأسنان بدراسة حالتك وإعداد خطتك خلال <strong style="color:#E8C88A">24–72 ساعة</strong>.</p><p style="color:#8FA1B2;font-size:.8rem;margin-top:1rem">تم فتح محادثة الواتساب لك تلقائياً — وإذا لم تفتح، يرجى مراسلتنا على: <a href="https://wa.me/201503308333" target="_blank" style="color:#C9A96E;text-decoration:underline">+20 150 330 8333</a>.</p></div>';
  });
})();

/* --- Block 5 --- */
(function(){
  'use strict';

  /* ═════════ 2. SCROLL PROGRESS ═════════ */
  const progress = document.getElementById('progress');
  let progTick = false;
  function updateProgress(){
    if(progTick) return;
    progTick = true;
    requestAnimationFrame(()=>{
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = h > 0 ? (window.scrollY/h*100)+'%' : '0%';
      progTick = false;
    });
  }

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
    updateProgress();
    updateHeader();
    if (typeof updateActiveChip === 'function') updateActiveChip();
    if (typeof revealManualFallback === 'function') revealManualFallback();
  }, {passive:true});

  /* ═════════ 4. REVEAL ON SCROLL — PREMIUM SHADE ═════════ */
  const revealEls = document.querySelectorAll('.reveal, .stagger');
  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(function(entries, observer){
        entries.forEach(function(e){
          if(e.isIntersecting){
            requestAnimationFrame(function(){
              e.target.classList.add('visible');
              observer.unobserve(e.target);
            });
          }
        });
      }, {rootMargin:'0px 0px -60px 0px', threshold:0.1})
    : null;

  if(io){
    revealEls.forEach(el=>io.observe(el));
  } else {
    revealEls.forEach(el=>el.classList.add('visible'));
  }

  /* Fallback removed for performance */

  /* ✅ Fallback 2: ضمان نهائي — يشتغل بس لو IO مش مدعوم */
  if(!('IntersectionObserver' in window)){
    setTimeout(()=>{
      document.querySelectorAll('.reveal:not(.visible), .stagger:not(.visible)')
        .forEach(el=>el.classList.add('visible'));
    }, 800);
  }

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
  if(heroImg && !prefersReduced && window.innerWidth > 768){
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
    if (!open.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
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

/* --- Block 6 --- */
/* ═══════════ DISCOVER EGYPT — Dynamic Gallery ═══════════ */
(function(){
  const galleryData = [
    // Historical
    { src:'/images/spencer-davis-ONVA6s03hg8-unsplash.webp', title:'أهرامات الجيزة', desc:'إحدى عجائب الدنيا السبع الخالدة تحت شمس مصر.', cat:'historical' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'أهرامات الجيزة', desc:'مشهد مهيب للأهرامات الخالدة من زاوية ساحرة.', cat:'historical' },
    { src:'/images/marco-d-abramo-aWx7N6qpZbM-unsplash.webp', title:'أهرامات الجيزة', desc:'عظمة التاريخ وحضارة تمتد لآلاف السنين.', cat:'historical' },
    { src:'/images/shreyas-nair-AA3QOukE92w-unsplash.webp', title:'معبد أبو سمبل', desc:'المعابد الصخرية الأسطورية في جنوب مصر.', cat:'historical' },
    { src:'/images/mo-gabrail-iuC3w8mLDcs-unsplash.jpg', title:'معبد دندرة', desc:'معبد أثري فريد بنقوش وأعمدة تحتفظ بألوانها.', cat:'historical' },
    { src:'/images/ahmed-shabana-ADa9bb3tqR4-unsplash.webp', title:'المعابد الفرعونية بالأقصر', desc:'نقوش وتماثيل تاريخية تحبس الأنفاس.', cat:'historical' },
    { src:'/images/abdullah-helwa-xcSzpi6zbW0-unsplash.webp', title:'فلوكة النيل في أسوان', desc:'إبحار هادئ بالمراكب الشراعية التقليدية على صفحة النيل.', cat:'historical' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'غروب النيل في أسوان', desc:'مشهد الغروب الساحر والسكينة على ضفاف النيل.', cat:'historical' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'نهر النيل العظيم', desc:'رحلة شراعية استرخائية في أحضان الطبيعة المصرية.', cat:'historical' },
    { src:'/images/martijn-vonk-jaqKMULkw2M-unsplash.webp', title:'معبد فيلة', desc:'المعبد الأسطوري الرائع وسط مياه النيل بأسوان.', cat:'historical' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'منطاد الأقصر الطائر', desc:'تحليق صباحي ممتع مع شروق الشمس فوق وادي الملوك.', cat:'historical' },
    // Cairo & Nile
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'كورنيش النيل بالقاهرة', desc:'إطلالات بانورامية خلابة على النيل وأبراج القاهرة.', cat:'cairo' },
    { src:'/images/hatem-ramadan-59RY-ykUIAg-unsplash.jpg', title:'نهر النيل في قلب العاصمة', desc:'شريان الحياة الذي يعبق بالتاريخ والحيوية.', cat:'cairo' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'سوق خان الخليلي التراثي', desc:'أشهر وأعرق الأسواق التاريخية في الشرق الأوسط.', cat:'cairo' },

    { src:'/images/johannes-hubner-Ck8sEhD2K4o-unsplash.jpg', title:'كورنيش الإسكندرية', desc:'عروس البحر الأبيض المتوسط بنسماتها العليلة.', cat:'coast' },
    { src:'/images/mohamed-ahmed-hXVQFxodBuY-unsplash.webp', title:'إطلالة بانورامية من برج القاهرة', desc:'مشهد شامل للقاهرة الكبرى والمعالم المحيطة.', cat:'cairo' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'القاهرة التاريخية والإسلامية', desc:'عمارة إسلامية مذهلة ومساجد تاريخية عريقة.', cat:'cairo' },
    // Red Sea
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'الغوص في البحر الأحمر', desc:'سباحة مع الدلافين وشعاب مرجانية خلابة ملونة.', cat:'redsea' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'شواطئ البحر الأحمر', desc:'رمال ذهبية ومياه فيروزية دافئة مثالية للاستجمام.', cat:'redsea' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'الشعاب المرجانية في الغردقة', desc:'أنقى بيئة بحرية وأجمل محميات مرجانية بالعالم.', cat:'redsea' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'عالم الأعماق في شرم الشيخ', desc:'تنوع بيولوجي بحري استثنائي ونادر.', cat:'redsea' },
    { src:'/images/jean-baptiste-d-FF8JX8lZnTc-unsplash.webp', title:'منتجعات البحر الأحمر الفاخرة', desc:'أجواء نقاهة واستجمام ملكية على الشاطئ مباشرة.', cat:'redsea' },
    { src:'/images/geoff-trodd-qCkX-fMGziE-unsplash.webp', title:'محميات الغوص العالمية', desc:'أفضل مواقع الغوص والاسترخاء في العالم.', cat:'redsea' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'السلاحف البحرية في مرسى علم', desc:'تجربة سباحة ممتعة وفريدة في الطبيعة العذراء.', cat:'redsea' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'محمية رأس محمد', desc:'جوهرة البحر الأحمر وأروع حدائق المرجان الطبيعية.', cat:'redsea' },
    // Coast
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'قلعة قايتباي بالإسكندرية', desc:'حصن تاريخي شامخ من القرن الخامس عشر على البحر.', cat:'coast' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'ميناء الإسكندرية التراثي', desc:'إطلالة بحرية متوسطية ساحرة ومطاعم المأكولات البحرية.', cat:'coast' },
    { src:'/images/flo-p-zpmvpEXM_Qc-unsplash.jpg', title:'شواطئ الإسكندرية', desc:'أجواء صيفية ومعمار كلاسيكي تاريخي عريق.', cat:'coast' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'شاطئ عجيبة في مرسى مطروح', desc:'منظر بانورامي جوي لصخور نحتتها الطبيعة ومياه نقية.', cat:'coast' },
    { src:'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22400%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23E8E0D0%22%2F%3E%3C%2Fsvg%3E', title:'خليج عجيبة الفيروزي', desc:'مياه فيروزية شفافة وتدرجات لونية تأسر القلوب.', cat:'coast' }
  ];

  const track = document.getElementById('galleryTrack');
  const tabs = document.querySelectorAll('.gallery-tab');
  const lightbox = document.getElementById('galleryLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxTitle = document.getElementById('lightboxTitle');
  const lightboxDesc = document.getElementById('lightboxDesc');

  if(!track) return;

  function render(category){
    const items = category === 'all' ? galleryData : galleryData.filter(i => i.cat === category);
    track.innerHTML = items.map(item => `
      <div class="gallery-card">
        <img src="${item.src}" loading="lazy" width="320" height="380" alt="${item.title} — ${item.desc}" decoding="async">
        <div class="gallery-card-overlay"></div>
        <div class="gallery-card-text">
          <h3>${item.title}</h3>
          <p>${item.desc}</p>
        </div>
      </div>
    `).join('');
    track.scrollLeft = 0;

    // اربط onerror كـ listener (بدون inline)
    track.querySelectorAll('.gallery-card img').forEach(img => {
      img.addEventListener('error', function(){
        this.parentElement.style.display = 'none';
      }, { once: true });
    });
  }

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      render(tab.dataset.cat);
    });
  });

  track.addEventListener('click', (e) => {
    const card = e.target.closest('.gallery-card');
    if(!card) return;
    const img = card.querySelector('img');
    if(!img || !img.src) return;
    const title = card.querySelector('h3').textContent;
    const desc = card.querySelector('p').textContent;
    lightboxImg.src = img.src;
    lightboxImg.alt = title + ' — ' + desc;
    lightboxTitle.textContent = title;
    lightboxDesc.textContent = desc;
    lightboxReturnFocus = document.activeElement;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var lightboxCloseBtn = document.getElementById('lightboxClose');
    if (lightboxCloseBtn) lightboxCloseBtn.focus();
  });

  let lightboxReturnFocus = null;
  function closeLightbox(){
    if (!lightbox.classList.contains('open')) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lightboxReturnFocus && typeof lightboxReturnFocus.focus === 'function') lightboxReturnFocus.focus();
  }
  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => { if(e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeLightbox(); });

  const prev = document.getElementById('galleryPrev');
  const next = document.getElementById('galleryNext');
  if(prev) prev.addEventListener('click', () => track.scrollBy({left:-340, behavior:'smooth'}));
  if(next) next.addEventListener('click', () => track.scrollBy({left:340, behavior:'smooth'}));

  render('all');
})();

/* --- Block 7 --- */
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

/* --- Block 8 --- */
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

    // Apply variant
    if (variant === 'B') {
      heroCta.textContent = 'احصل على خطتي وتكلفتي مجاناً ←';
    } else if (variant === 'C') {
      heroCta.textContent = 'وفر 60–75% — ابدأ التقييم الطبي مجاناً ←';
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
      priceEl.innerHTML = '<span style="text-decoration:line-through;color:#8FA1B2;font-size:1.2rem;font-family:sans-serif;font-weight:400;margin-left:8px;">6,400 ريال</span> + 13,500 <span class="text-base font-sans font-normal text-nile-muted">ريال</span>';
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
      urgencyEl.textContent = 'مقاعد محدودة لـ 20 مريضاً فقط — الأسبقية بحسب أسبقية الحجز.';
      availabilityLink.parentElement.appendChild(urgencyEl);
    }

    trackEvent('ab_test_impression', { test_name: TEST, variant: variant });
  })();

})();

/* --- Block 9 --- */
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
        // أعد الضغط مرة واحدة بس علشان مايمشيش دلوقتي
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
      const msg = encodeURIComponent(`مرحباً نايل سمايل، أود الحصول على مراجعة سريرية مجانية للأشعة. إيميلي: ${email}`);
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
      const successHTML = `
        <div class="exit-popup-success">
          <div class="exit-popup-success-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#1F2A36" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h3>تم استلام طلبك بنجاح</h3>
          <p>فتحنا لك محادثة الواتساب. سيقوم استشاري زراعة الأسنان بدراسة حالتك والرد عليك خلال <strong>24–72 ساعة</strong>.</p>
          <p style="margin-top:1rem;font-size:.78rem;color:#AE9164;font-style:italic">إذا لم تفتح محادثة الواتساب تلقائياً، يمكنك مراسلتنا مباشرة على: 333 330 150 20+.</p>
        </div>
      `;
      // Keep close button, replace rest
      const closeBtn = box.querySelector('.exit-popup-close');
      box.innerHTML = '';
      box.appendChild(closeBtn);
      box.insertAdjacentHTML('beforeend', successHTML);

      // Auto-close after 6s
      setTimeout(() => closePopup(), 6000);
    });
  }

})();

/* --- Block 10 --- */
(function(){
  'use strict';
  function initBASliders(){
    const resultsSection = document.getElementById('results');
    if (!resultsSection) return;
    const grid = resultsSection.querySelector('.grid.grid-cols-1.md\\:grid-cols-3');
    if (!grid) return;

    const cards = grid.querySelectorAll('.card.overflow-hidden');
    cards.forEach((card, idx) => {
      const imgs = card.querySelectorAll('img');
      if (imgs.length < 2) return;
      const beforeImg = imgs[0].src;
      const afterImg = imgs[1].src;
      const altB = imgs[0].alt || 'Before';
      const altA = imgs[1].alt || 'After';

      const mediaWrapper = card.querySelector('.grid.grid-cols-2');
      if (!mediaWrapper) return;

      const sliderHTML = `
        <div class="ba-slider-wrap">
          <div class="ba-slider">
            <img class="ba-after" src="${afterImg}" alt="${altA}" width="600" height="600" loading="lazy" decoding="async">
            <div class="ba-before-layer">
              <img class="ba-before" src="${beforeImg}" alt="${altB}" width="600" height="600" loading="lazy" decoding="async">
            </div>
            <div class="ba-handle">
              <div class="ba-handle-circle">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-left:-4px">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </div>
            </div>
            <span class="ba-label ba-label-before">Before</span>
            <span class="ba-label ba-label-after">After</span>
          </div>
        </div>
      `;
      mediaWrapper.outerHTML = sliderHTML;

      const slider = card.querySelector('.ba-slider');
      const beforeLayer = card.querySelector('.ba-before-layer');
      const beforeImgEl = card.querySelector('.ba-before');
      const handle = card.querySelector('.ba-handle');

      function syncBeforeImgWidth() {
        beforeImgEl.style.width = slider.offsetWidth + 'px';
      }
      syncBeforeImgWidth();
      window.addEventListener('resize', syncBeforeImgWidth, {passive:true});

      let dragging = false;

      function setPercent(pct) {
        pct = Math.max(0, Math.min(100, pct));
        beforeLayer.style.width = pct + '%';
        handle.style.left = pct + '%';
      }

      function onStart(clientX) {
        dragging = true;
        slider.style.cursor = 'grabbing';
      }
      function onMove(clientX) {
        if (!dragging) return;
        const rect = slider.getBoundingClientRect();
        const x = clientX - rect.left;
        setPercent((x / rect.width) * 100);
      }
      function onEnd() {
        dragging = false;
        slider.style.cursor = 'ew-resize';
      }

      slider.addEventListener('mousedown', e => { e.preventDefault(); onStart(e.clientX); });
      window.addEventListener('mousemove', e => onMove(e.clientX));
      window.addEventListener('mouseup', onEnd);

      slider.addEventListener('touchstart', e => onStart(e.touches[0].clientX), {passive:true});
      slider.addEventListener('touchmove', e => onMove(e.touches[0].clientX), {passive:true});
      slider.addEventListener('touchend', onEnd, {passive:true});

      if ('IntersectionObserver' in window) {
        let animated = false;
        const obs = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting && !animated) {
              animated = true;
              setTimeout(() => {
                let start = null;
                const keyframes = [{t:0,v:50},{t:500,v:20},{t:1100,v:80},{t:1700,v:50}];
                function stepAnim(ts) {
                  if (!start) start = ts;
                  const elapsed = ts - start;
                  let fromKf = keyframes[0], toKf = keyframes[1];
                  for (let i = 0; i < keyframes.length - 1; i++) {
                    if (elapsed >= keyframes[i].t && elapsed <= keyframes[i+1].t) {
                      fromKf = keyframes[i]; toKf = keyframes[i+1]; break;
                    }
                  }
                  const p = (elapsed - fromKf.t) / (toKf.t - fromKf.t);
                  const eased = 1 - Math.pow(1 - Math.min(p,1), 3);
                  setPercent(fromKf.v + (toKf.v - fromKf.v) * eased);
                  if (elapsed < keyframes[keyframes.length-1].t) requestAnimationFrame(stepAnim);
                }
                requestAnimationFrame(stepAnim);
              }, idx * 300);
              obs.disconnect();
            }
          });
        }, { threshold: 0.3 });
        obs.observe(slider);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBASliders);
  } else {
    initBASliders();
  }
})();

/* --- Block 11 --- */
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

/* --- Block 12 --- */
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
  if (heroImg && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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

  // Reveal on scroll — enhance
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('.reveal, .stagger').forEach(el=>obs.observe(el));
  }
})();

/* --- Block 13 --- */
/* ═══════════════════ SEARCH ENGINE ═══════════════════ */
(function(){
  'use strict';

  /* ───── Build Search Index from all sections ───── */
  var searchIndex = [];

  function buildIndex(){
    searchIndex = [];
    var main = document.getElementById('main');
    if(!main) return;

    // Manual friendly titles + keywords
    var meta = {
      'packages':        { title:'باقات العلاج والأسعار', kw:'الأسعار التكلفة باقات زراعة الأسنان الكل على 4 فك كامل عرض سعر' },
      'founder':         { title:'المؤسس — د. عمر فتحي', kw:'طبيب أسنان استشاري مؤسس مرخص جراح عمر' },
      'results':         { title:'قبل وبعد — الحالات الإكلينيكية', kw:'نتائج صور حالات سريرية ابتسامة ابتسامات' },
      'reviews':         { title:'برنامج المرضى الأوائل', kw:'تقييمات تجارب المرضى ثقة مراجعات' },
      'guarantees':      { title:'الضمانات وحماية المريض', kw:'ضمان استرداد وثيقة حماية سياسة' },
      'legal':           { title:'الإطار القانوني وحقوق المريض', kw:'قانون حقوق حماية قانون المسؤولية الطبية' },
      'faq':             { title:'الأسئلة الشائعة', kw:'أسئلة إجابات مساعدة استفسارات' },
      'consult':         { title:'طلب تقييم طبي مجاني', kw:'استشارة حجز تقييم أشعة تواصل' },
      'science':         { title:'العلوم الإكلينيكية والطبية', kw:'علم أبحاث دراسات زراعة أحياء' },
      'why-egypt':       { title:'لماذا مصر والقاهرة', kw:'مصر سياحة علاجية سفر وجهة القاهرة' },
      'why-prices':      { title:'لماذا أسعارنا عادلة وشفافة', kw:'أسعار شفافية تكلفة مقارنة' },
      'comparison':      { title:'مصر مقابل تركيا والمكسيك', kw:'مقارنة تركيا المكسيك منافسة' },
      'team':            { title:'أطباؤنا ونخبة الاستشاريين', kw:'أطباء فريق استشاريون جراحون تخصص' },
      'comfort':         { title:'التخدير والراحة التامة', kw:'تخدير وريدي ألم راحة موضعي بدون ألم' },
      'bone-graft':      { title:'خامات زراعة وتطعيم العظام', kw:'عظم طعم عظمي رفع الجيب الفكي' },
      'crown-materials': { title:'خامات التيجان والتركيبات التعويضية', kw:'زركونيا إيماكس تيجان تركيبات خامات' },
      'orthodontics':    { title:'تقويم الأسنان — الشفاف مقابل التقليدي', kw:'تقويم شفاف قوالب إنفزلاين' },
      'travel':          { title:'السفر والإجراءات اللوجستية', kw:'سفر طيران فيزا استقبال مطار تنقلات' },
      'travel-addons':   { title:'إضافات السفر والكونسيرج', kw:'إضافات فندق سائق كونسيرج رعاية خاصة' },
      'curated-tours':   { title:'جولات سياحية وتجارب منتقاة', kw:'جولات أهرامات الأقصر النيل سياحة رحلات' },
      'journey':         { title:'رحلة المريض العلاجية', kw:'رحلة خطوات مسار جدول زمني' },
      'timeline':        { title:'الجدول الزمني يوماً بيوم', kw:'جدول أيام مواعيد بروتوكول' },
      'recovery':        { title:'مراحل التعافي أسبوعاً بأسبوع', kw:'تعافي شفاء أسابيع عناية بعد الجراحة' },
      'risks':           { title:'المخاطر والشفافية الطبية', kw:'مخاطر مضاعفات أمان آثار جانبية' },
      'payment':         { title:'طرق الدفع والأمان المالي', kw:'دفع أمان عربون تحويل سداد' },
      'discover-egypt':  { title:'اكتشف مصر', kw:'اكتشف مصر صور سياحة معالم' },
      'location':        { title:'موقع المركز والعيادة', kw:'موقع عنوان خريطة عيادة القاهرة الشيخ زايد أركان بلازا' },
      'academic':        { title:'المكانة والاعتمادات الأكاديمية', kw:'جامعة تدريب تعليم شهادات' },
      'price-anchor':    { title:'مقارنة الأسعار والتوفير', kw:'أسعار مقارنة توفير الخليج' },
      'trust':           { title:'الاعتمادات والتراخيص الرسمية', kw:'اعتمادات ثقة جهار إيزو هيئة الدواء' },
      'trust-stats':     { title:'إحصائيات وأرقام الثقة', kw:'إحصاءات أرقام نجاح خبرة نسبة النجاح' },
      'global-patients': { title:'مرضانا حول العالم — خريطة الانتشار', kw:'دول عالم دولي مرضى خريطة الخليج السعودية الإمارات الكويت' },
      'who-for':         { title:'لمن هذه الخدمة العلاجية', kw:'لمن تناسب مرشحين متطلبات' },
      'peace-of-mind':   { title:'راحة البال والضمان المستمر', kw:'راحة بال متابعة رعاية دائمة' },
      'implant-systems': { title:'أنظمة الزرعات — شفافية مطلقة', kw:'سترومان نوبل بيوكير أوستيم مقارنة ماركات زراعة' },
      'brutal-truth':    { title:'الحقيقة الصادمة حول الزرعات الرخيصة', kw:'زرعات رخيصة مخاطر فشل تجاري تقليد' },
      'surface-material':{ title:'علوم الأسطح والسبائك الحيوية', kw:'أسطح روكسوليد تيتانيوم اندماج عظمي' },
      'technology-stack':{ title:'منظومة التكنولوجيا المتقدمة 2026', kw:'أشعة مقطعية روبوت دلائل جراحية ذكاء اصطناعي' },
      'clinical-protocol':{ title:'البروتوكول الإكلينيكي الوقائي', kw:'وقاية التهاب الأنسجة صيانة نظافة فم' },
      'cost-of-cheap':   { title:'التكلفة الحقيقية للزرعات الرديئة', kw:'تكلفة رخيص فشل استبدال إعادة علاج' },
      'warranty-truth':  { title:'حقيقة الضمان الطبي العالمي', kw:'ضمان الشركة المصنعة ضمان العيادة مدى الحياة رقم التشغيلة' },
      'implant-passport':{ title:'جواز سفر الزرعات السنية', kw:'جواز سفر رقم التشغيلة ضمان كود باركود' },
      'verify-us':       { title:'تحقق من تراخيصنا واعتماداتنا', kw:'تحقق تراخيص اعتمادات شهادات وثائق' },
      'doctor-credentials':{ title:'مؤهلات واعتمادات الأطباء', kw:'مؤهلات نقابة ماجستير دكتوراه خبرة' },
      'destination-deep-dive':{ title:'مصر مقابل تركيا والمكسيك — مقارنة تفصيلية', kw:'تركيا المكسيك مقارنة وجهات علاجية' }
    };

    // Build from DOM
    main.querySelectorAll('section[id]').forEach(function(sec){
      var id = sec.id;
      var m = meta[id] || {};
      var heading = sec.querySelector('h2, h3.h2-as-h3');
      var title = m.title || (heading ? heading.textContent.trim() : id);
      var kw = (m.kw || '') + ' ' + title + ' ' + (sec.textContent || '').slice(0, 800);
      searchIndex.push({
        id: id,
        title: title,
        keywords: kw.toLowerCase(),
        anchor: '#' + id
      });
    });
  }

  /* ───── Search function ───── */
  function search(query){
    if(!query || query.length < 2) return [];
    var q = query.toLowerCase().trim();
    var terms = q.split(/\s+/).filter(function(t){ return t.length > 0; });

    var results = [];
    searchIndex.forEach(function(item){
      var score = 0;
      var text = item.keywords;
      var titleLower = item.title.toLowerCase();

      // Score: title match = 5, keyword match = 1 per term
      terms.forEach(function(term){
        if(titleLower.indexOf(term) !== -1) score += 5;
        var re = new RegExp(term, 'gi');
        var matches = text.match(re);
        if(matches) score += matches.length;
      });

      if(score > 0) results.push({ item: item, score: score });
    });

    results.sort(function(a,b){ return b.score - a.score; });
    return results.slice(0, 8);
  }

  /* ───── Highlight matched text ───── */
  function highlight(text, query){
    if(!query) return text;
    var terms = query.toLowerCase().split(/\s+/).filter(function(t){ return t.length > 1; });
    var out = text;
    terms.forEach(function(t){
      var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  /* ───── Render results ───── */
  var modal = document.getElementById('searchModal');
  var input = document.getElementById('searchModalInput');
  var resultsEl = document.getElementById('searchModalResults');
  var activeIndex = 0;
  var currentResults = [];

  function renderResults(query){
    currentResults = search(query);
    activeIndex = 0;

    if(!query || query.length < 2){
      resultsEl.innerHTML = '<div class="search-empty">' +
        '<strong>ابدأ الكتابة للبحث…</strong>' +
        'ابحث عن: الباقات، الأسعار، النتائج، المؤسس، الضمان، الأسئلة الشائعة، الجولات — أي شيء.' +
      '</div>';
      return;
    }

    if(currentResults.length === 0){
      resultsEl.innerHTML = '<div class="search-empty">' +
        '<strong>لم يتم العثور على نتائج</strong>' +
        'جرّب: "الباقات"، "الأسعار"، "المؤسس"، "الضمان"، "الجولات"، "الأسئلة الشائعة"' +
      '</div>';
      return;
    }

    resultsEl.innerHTML = currentResults.map(function(r, i){
      return '<a href="' + r.item.anchor + '" class="search-result-item' +
        (i === 0 ? ' active' : '') + '" data-index="' + i + '">' +
        '<strong>' + highlight(r.item.title, query) + '</strong>' +
        '<span>الانتقال إلى القسم ←</span>' +
      '</a>';
    }).join('');
  }

  function openSearch(){
    if(!modal) return;
    buildIndex();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    document.body.style.overflow = 'hidden';
    setTimeout(function(){ input.focus(); input.select(); }, 100);
    renderResults(input.value);
  }
  function closeSearch(){
    if(!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden','true');
    document.body.style.overflow = '';
    input.value = '';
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

  function jumpToActive(){
    if(currentResults.length === 0) return;
    var target = currentResults[activeIndex].item.anchor;
    closeSearch();
    setTimeout(function(){
      var el = document.querySelector(target);
      if(el){
        var headerH = (document.querySelector('.site-header') || {}).offsetHeight || 0;
        var y = el.getBoundingClientRect().top + window.pageYOffset - headerH - 20;
        window.scrollTo({ top:y, behavior:'smooth' });
      }
    }, 150);
  }

  /* ───── Attach events ───── */
  var trigger = document.getElementById('searchTrigger');
  if(trigger){
    /* معالج زر البحث موجود في dynamicUIScript — تم إزالة المستمع المكرر */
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

    resultsEl.addEventListener('click', function(e){
      var item = e.target.closest('.search-result-item');
      if(!item) return;
      e.preventDefault();
      var idx = parseInt(item.dataset.index || '0', 10);
      activeIndex = idx;
      jumpToActive();
    });
  }
})();

/* --- Block 14 --- */
(function(){
  var toggles = document.querySelectorAll('#darkModeToggle, #mobileDarkModeToggle');
  if(toggles.length === 0) return;
  var isDark = localStorage.getItem('nileDarkMode') === 'true';
  if(isDark) document.documentElement.classList.add('dark-mode');
  toggles.forEach(function(btn) {
    btn.addEventListener('click', function(){
      var dark = document.documentElement.classList.toggle('dark-mode');
      localStorage.setItem('nileDarkMode', dark ? 'true' : 'false');
    });
  });
})();

/* --- Block 15 --- */
(function(){
  'use strict';
  function centerMapOnMobile(){
    if (window.innerWidth > 767) return;
    var wrap = document.querySelector('.world-map-wrap');
    if (!wrap) return;
    // Center on Egypt (hub at 55% of SVG)
    var maxScroll = wrap.scrollWidth - wrap.clientWidth;
    if (maxScroll <= 0) return;
    // Egypt is at حوالي 50% of SVG width after viewBox change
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

/* --- Block 16 --- */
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

/* --- Block 17 --- */
(function() {
  'use strict';

  // 1. Search Modal Logic (Toggle & Fix)
  var trigger = document.getElementById('searchTrigger');
  var modal = document.getElementById('searchModal');
  
  if (trigger && modal) {
    trigger.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation(); // Prevent event bubbling
      
      var isOpen = modal.classList.contains('open');
      if (isOpen) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      } else {
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        var input = document.getElementById('searchModalInput');
        if (input) setTimeout(function() { input.focus(); }, 100);
      }
    });
    
    // Close on overlay click or close button
    modal.addEventListener('click', function(e) {
      if (e.target === modal || e.target.hasAttribute('data-search-close') || e.target.closest('[data-search-close]')) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
    });
    
    // ESC key to close
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
    });
  }

  // 2. Dynamic Header & Dock Theming (Pure IntersectionObserver — Zero Layout Thrashing)
  var header = document.getElementById('header');
  var dock = document.getElementById('appleDock');
  var darkSections = document.querySelectorAll('.hero, .bg-nile-blue, .bg-nile-blue-dark, #science, #consult, #turkey-rescue, #top-tier, #guarantees, #legal');

  if (header && darkSections.length) {
    var intersectingDarkHeader = new Set();
    var wasHeaderDark = null;
    var headerObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          intersectingDarkHeader.add(entry.target);
        } else {
          intersectingDarkHeader.delete(entry.target);
        }
      });
      var isDark = intersectingDarkHeader.size > 0;
      if (isDark !== wasHeaderDark) {
        wasHeaderDark = isDark;
        requestAnimationFrame(function() {
          header.classList.toggle('theme-dark', isDark);
          header.classList.toggle('theme-light', !isDark);
        });
      }
    }, { rootMargin: '0px 0px -85% 0px', threshold: 0 });

    darkSections.forEach(function(sec) { headerObserver.observe(sec); });
  }

  if (dock && darkSections.length) {
    var intersectingDarkDock = new Set();
    var wasDockDark = null;
    var dockThemeObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          intersectingDarkDock.add(entry.target);
        } else {
          intersectingDarkDock.delete(entry.target);
        }
      });
      var isDark = intersectingDarkDock.size > 0;
      if (isDark !== wasDockDark) {
        wasDockDark = isDark;
        requestAnimationFrame(function() {
          dock.classList.toggle('theme-dark', isDark);
          dock.classList.toggle('theme-light', !isDark);
        });
      }
    }, { rootMargin: '-85% 0px 0px 0px', threshold: 0 });

    darkSections.forEach(function(sec) { dockThemeObserver.observe(sec); });
  }

  // 3. Dock Active State (Debounced & Layout-Thrashing-Proof)
  var dockItems = document.querySelectorAll('.dock-item[data-target]');
  if (dockItems.length) {
    var navSections = Array.from(dockItems).map(function(item) {
      return { el: document.getElementById(item.getAttribute('data-target')), link: item };
    }).filter(function(s) { return s.el !== null; });

    var currentActive = '';
    var activeObserver = new IntersectionObserver(function(entries) {
      var latestIntersectingId = null;
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          latestIntersectingId = entry.target.id;
        }
      });

      if (latestIntersectingId && latestIntersectingId !== currentActive) {
        currentActive = latestIntersectingId;
        requestAnimationFrame(function() {
          dockItems.forEach(function(item) {
            item.classList.toggle('active', item.getAttribute('data-target') === currentActive);
          });
        });
      }
    }, { rootMargin: '-20% 0px -50% 0px', threshold: 0.1 });

    navSections.forEach(function(s) { activeObserver.observe(s.el); });
  }
})();

/* --- Block 18 --- */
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

/* --- Block 19 --- */
document.addEventListener('DOMContentLoaded', function() {
    // 4. إصلاح اللوجو (منع الانتقال للإنجليزي بسبب وسم base)
    var logoLink = document.querySelector('.logo');
    if(logoLink) {
      logoLink.style.cursor = 'pointer';
      logoLink.addEventListener('click', function(e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // 5. إصلاح جميع الروابط الداخلية (#) حتى لا تنتقل للإنجليزي
    document.querySelectorAll('a[href^="#"]').forEach(function(link) {
      link.addEventListener('click', function(e) {
        var targetId = this.getAttribute('href');
        if(targetId === '#') return;
        
        var targetElement = document.querySelector(targetId);
        if(targetElement) {
          e.preventDefault();
          var headerHeight = document.querySelector('.site-header').offsetHeight || 90;
          var elementPosition = targetElement.getBoundingClientRect().top + window.pageYOffset;
          
          window.scrollTo({
            top: elementPosition - headerHeight - 20,
            behavior: 'smooth'
          });
        }
      });
    });
  });

/* --- Block 20 --- */
(function(){
    const form = document.getElementById('xrayForm');
    if (!form) return;

    form.addEventListener('submit', function(e){
      e.preventDefault();

      const name = (document.getElementById('patientName').value || '').trim();
      const country = document.getElementById('patientCountry').value;
      const phone = (document.getElementById('patientPhone').value || '').trim();
      const fileInput = document.getElementById('xrayFile');
      const file = fileInput.files && fileInput.files[0];

      if (!name || !country || !phone) {
        alert('يرجى إكمال الاسم والدولة ورقم الواتساب.');
        return;
      }

      const countryMap = { SA:'السعودية', AE:'الإمارات', KW:'الكويت',
                           QA:'قطر', BH:'البحرين', OM:'عمان', OTHER:'أخرى' };

      const lines = [
        '🏥 *طلب تقييم طبي مجاني — نايل سمايل كونسيرج*',
        '',
        '👤 الاسم: ' + name,
        '🌍 الدولة: ' + (countryMap[country] || country),
        '📱 واتساب: ' + phone
      ];

      if (file) {
        lines.push('');
        lines.push('📎 *ملاحظة:* سأرسل صورة الأشعة في المحادثة الآن.');
      }

      lines.push('');
      lines.push('— أُرسلت من الموقع: nilesmileconcierge.com/ar/');

      const text = encodeURIComponent(lines.join('\n'));
      const waURL = 'https://wa.me/201503308333?text=' + text;

      if (typeof gtag === 'function') {
        gtag('event', 'xray_form_submit', {
          event_category: 'Lead',
          event_label: country
        });
      }

      window.open(waURL, '_blank', 'noopener,noreferrer');

      form.innerHTML = '<p style="text-align:center;padding:2rem;color:#2F855A;font-family:IBM Plex Sans Arabic,sans-serif;">✅ تم استلام طلبك. سيفتح واتساب في تاب جديد — اضغط "إرسال" لإتمام الطلب.</p>';
    });
  })();

/* --- Block 21 --- */
(function(){
  'use strict';
  const input = document.getElementById('gulfQuote');
  const select = document.getElementById('procedureType');
  const btn = document.getElementById('decodeBtn');
  const result = document.getElementById('decoderResult');
  if (!input || !btn || !result) return;
  function fmt(n){ return n.toLocaleString('en-US'); }
  btn.addEventListener('click', function(){
    const gulf = parseFloat(input.value);
    if (!gulf || gulf < 5000) {
      alert('يرجى إدخال قيمة تسعيرة صحيحة (5,000 ريال على الأقل).');
      input.focus(); return;
    }
    const opt = select.options[select.selectedIndex];
    const egypt = parseFloat(opt.dataset.egypt);
    const savings = Math.max(0, gulf - egypt);
    document.getElementById('resGulf').textContent = fmt(gulf);
    document.getElementById('resEgypt').textContent = fmt(egypt);
    document.getElementById('resSavings').textContent = fmt(savings);
    const total = gulf + egypt;
    document.getElementById('barGulf').style.width = (gulf / total * 100) + '%';
    document.getElementById('barEgypt').style.width = (egypt / total * 100) + '%';
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    if (typeof gtag === 'function') {
      gtag('event', 'quote_decoded', { event_category: 'Engagement', event_label: opt.value, value: savings });
    }
  });
})();

/* --- Block 22 --- */
document.addEventListener("DOMContentLoaded", function() {
  document.body.classList.add('js-enabled');
  const reveals = document.querySelectorAll('.reveal, .card, .section-heading, details, .bg-modern-teaser');
  reveals.forEach(el => el.classList.add('fade-in-up'));

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });

  document.querySelectorAll('.fade-in-up').forEach(el => observer.observe(el));
});

/* --- Block 23 --- */
document.addEventListener("DOMContentLoaded", () => {
  const counters = document.querySelectorAll('.stat-number');
  counters.forEach(counter => {
    const raw = (counter.innerText || '').trim();
    const numericMatch = raw.match(/^([0-9.]+)(.*)$/);
    if (!numericMatch) return;
    const target = parseFloat(numericMatch[1]);
    const suffix = numericMatch[2];
    if (isNaN(target)) return;

    let current = 0;
    const increment = target / 50;
    const updateCounter = () => {
      current += increment;
      if (current < target) {
        counter.innerText = (target % 1 !== 0 ? current.toFixed(1) : Math.ceil(current)) + suffix;
        requestAnimationFrame(updateCounter);
      } else {
        counter.innerText = target + suffix;
      }
    };
    updateCounter();
  });
});
