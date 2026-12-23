#!/usr/bin/env node
'use strict';

/**
 * ONE-SHOT Phase-3 migration script.
 *
 * ⚠️ Re-run safety: this script REGENERATES assets/site.css and rewrites the
 * gallery block in assets/site.js. It is idempotent for structure — site.css is
 * fully overwritten (never appended), so re-running will NOT duplicate @layer or
 * any other CSS blocks. However, it WILL overwrite manual post-generation edits
 * (tourism transit strings, is-subpage banner padding, the reduced-motion block).
 * Only run it against a clean tree; do not re-run to "re-apply" hand edits.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// 1. DEDUPLICATE & MODERNIZE assets/site.css (idempotent)
let siteCss = fs.readFileSync(path.join(ROOT, 'assets', 'site.css'), 'utf8');
const modernMarker = '/* ═══ MODERN 2026 LAYER';
const phase1Idx = siteCss.indexOf('/* ═══ PHASE 1 2026 TOKENS');
const legacySliceEnd = siteCss.indexOf(modernMarker) !== -1 ? siteCss.indexOf(modernMarker) : (phase1Idx !== -1 ? phase1Idx : siteCss.length);
let legacyRaw = siteCss.slice(0, legacySliceEnd)
  .replace(/^@layer legacy;[\s\S]*?@layer legacy\s*\{/m, '')
  .replace(/\}\s*$/, '');

// Trim redundant sharp-corner rules from legacyRaw while preserving all layout rules
const legacyCleaned = legacyRaw
  .replace(/\/\* ={4,} CARDS[\s\S]*?\.card-top-blue\{[^}]*\}/g, '')
  .replace(/border-radius:\s*[234]px\s*;/g, 'border-radius: 12px;')
  .replace(/border-radius:\s*4px 4px 0 0\s*;/g, 'border-radius: 16px 16px 0 0;');

const modernCss = `
@layer legacy;

@layer legacy {
${legacyCleaned}
}

/* ═══ MODERN 2026 LAYER (unlayered so it cleanly overrides legacy & styles.css) ═══ */
  @view-transition {
    navigation: auto;
  }

  :root {
    --nsc-radius-card: 18px;
    --nsc-radius-inner: 12px;
    --nsc-radius-table: 16px;
    --nsc-radius-details: 14px;
    --nsc-radius-pill: 9999px;

    --nsc-surface-light: #FFFFFF;
    --nsc-surface-soft: #FBFAF7;
    --nsc-surface-beige: #F6F3EE;
    --nsc-border-light: rgba(174, 145, 100, 0.24);
    --nsc-border-strong: rgba(174, 145, 100, 0.42);
    --nsc-shadow-card: 0 10px 30px rgba(31, 42, 54, 0.06);
    --nsc-shadow-card-hover: 0 22px 46px rgba(31, 42, 54, 0.13);

    --nsc-ink-primary: #1F2A36;
    --nsc-ink-secondary: #334155;
    --nsc-ink-muted: #475569;

    --nsc-table-head-bg: #1F2A36;
    --nsc-table-head-ink: #F6F3EE;
    --nsc-table-zebra: rgba(246, 243, 238, 0.55);
    --nsc-table-hover: rgba(174, 145, 100, 0.08);
    --nsc-table-divider: rgba(174, 145, 100, 0.16);
  }

  html.dark-mode {
    --nsc-surface-light: #141920;
    --nsc-surface-soft: #181E26;
    --nsc-surface-beige: #1C232D;
    --nsc-border-light: rgba(232, 200, 138, 0.20);
    --nsc-border-strong: rgba(232, 200, 138, 0.40);
    --nsc-shadow-card: 0 12px 32px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.04);
    --nsc-shadow-card-hover: 0 22px 48px rgba(0, 0, 0, 0.50), inset 0 1px 0 rgba(232, 200, 138, 0.12);

    --nsc-ink-primary: #F6F3EE;
    --nsc-ink-secondary: #E2E8F0;
    --nsc-ink-muted: #CBD5E1;

    --nsc-table-head-bg: #0E1318;
    --nsc-table-head-ink: #E8C88A;
    --nsc-table-zebra: rgba(255, 255, 255, 0.028);
    --nsc-table-hover: rgba(232, 200, 138, 0.07);
    --nsc-table-divider: rgba(232, 200, 138, 0.14);
  }

  /* ═══ SUBPAGE HEADER CLEARANCE & SINGLE-NAV DOCK RULES ═══ */
  body.is-subpage main {
    margin-top: calc(var(--nsc-h-height, 52px) + 24px);
  }

  @media (min-width: 1024px) {
    #appleDock,
    .apple-dock {
      display: none !important;
    }
  }

  @media (max-width: 1023px) {
    body {
      padding-bottom: calc(84px + env(safe-area-inset-bottom, 0px));
    }
    #appleDock,
    .apple-dock {
      padding-bottom: max(0.45rem, env(safe-area-inset-bottom, 0px));
    }
  }

  /* ═══ HERO SCRIM & NON-CRUSHING CTA GROUP ═══ */
  .hero-overlay {
    background: linear-gradient(180deg, rgba(10, 13, 16, 0.74) 0%, rgba(15, 23, 34, 0.68) 55%, rgba(10, 13, 16, 0.88) 100%) !important;
  }

  .hero-cta-group {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    justify-content: center;
    align-items: stretch;
    max-width: 44rem;
    margin: 0 auto;
  }
  .hero-cta-group .btn {
    width: 100%;
    text-align: center;
    border-radius: var(--nsc-radius-pill);
  }
  @media (min-width: 640px) {
    .hero-cta-group {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
    }
    .hero-cta-group .btn {
      width: auto;
      flex: 0 0 auto;
      white-space: nowrap;
    }
  }

  /* ═══ MODERN CARDS, BOXES, ACCORDIONS, MODALS ═══ */
  .card,
  .proof-card,
  .founder-card,
  .protocol-card,
  .timeline-card,
  .bg-nile-beige.border-t-4,
  .tier-card {
    border-radius: var(--nsc-radius-card) !important;
    border: 1px solid var(--nsc-border-light);
    box-shadow: var(--nsc-shadow-card);
  }
  .card:hover,
  .proof-card:hover {
    border-color: var(--nsc-border-strong);
    box-shadow: var(--nsc-shadow-card-hover);
  }
  .ba-slider {
    border-radius: var(--nsc-radius-card) var(--nsc-radius-card) 0 0 !important;
  }
  details,
  details.science-accordion {
    border-radius: var(--nsc-radius-details) !important;
    border: 1px solid var(--nsc-border-light);
  }
  .modal-content,
  .search-modal-box {
    border-radius: var(--nsc-radius-card) !important;
  }
  .search-modal-input-wrap,
  input[type="text"],
  input[type="email"],
  input[type="tel"],
  select,
  textarea {
    border-radius: var(--nsc-radius-inner) !important;
  }

  /* ═══ MODERN RESPONSIVE TABLES ═══ */
  .table-wrap {
    border-radius: var(--nsc-radius-table) !important;
    border: 1px solid var(--nsc-border-light);
    border-top: 4px solid #AE9164;
    background: var(--nsc-surface-light);
    box-shadow: var(--nsc-shadow-card);
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
  }
  .table-wrap table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    min-width: 640px;
  }
  .table-wrap thead th {
    position: sticky;
    top: 0;
    z-index: 2;
    background: var(--nsc-table-head-bg);
    color: var(--nsc-table-head-ink);
    font-weight: 600;
    padding: 1rem 1.15rem;
    border-bottom: 1px solid var(--nsc-border-strong);
  }
  [dir="rtl"] .table-wrap th,
  [dir="rtl"] .table-wrap td {
    text-align: right;
  }
  .table-wrap th.center,
  .table-wrap td.center {
    text-align: center;
  }
  .table-wrap tbody tr:nth-child(even) {
    background: var(--nsc-table-zebra);
  }
  .table-wrap tbody tr:hover {
    background: var(--nsc-table-hover);
  }
  .table-wrap td {
    padding: 0.95rem 1.15rem;
    color: var(--nsc-ink-secondary);
    border-bottom: 1px solid var(--nsc-table-divider);
    vertical-align: top;
  }
  .table-wrap tbody tr:last-child td {
    border-bottom: none;
  }
  .table-wrap .td-label {
    color: var(--nsc-ink-primary);
    font-weight: 600;
  }
  html.dark-mode .table-wrap {
    background: var(--nsc-surface-light);
    border-color: var(--nsc-border-light);
    border-top-color: #E8C88A;
  }
  html.dark-mode .table-wrap .td-label {
    color: #F6F3EE;
  }

  /* ═══ WHATSAPP HANDOFF CARD (#consult Step 4) ═══ */
  .whatsapp-handoff-card {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
    padding: 1.35rem 1.4rem;
    border-radius: var(--nsc-radius-card);
    background: rgba(15, 23, 34, 0.85);
    border: 1px solid rgba(37, 211, 102, 0.38);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.22);
    text-align: start;
  }
  .whatsapp-handoff-icon {
    flex-shrink: 0;
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: rgba(37, 211, 102, 0.16);
    border: 1px solid rgba(37, 211, 102, 0.42);
    color: #4ADE80;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .whatsapp-handoff-title {
    color: #F6F3EE;
    font-size: 0.95rem;
    font-weight: 700;
    margin: 0 0 0.35rem;
  }
  .whatsapp-handoff-desc {
    color: #CBD5E1;
    font-size: 0.84rem;
    line-height: 1.65;
    margin: 0;
  }
  #consult .text-gray-400 {
    color: #CBD5E1 !important;
  }

  /* ═══ DISTINCT ROUTE HERO BANNERS & SCIENCE TOC & FAQ FILTER ═══ */
  .route-hero-banner {
    background: linear-gradient(135deg, #0F1722 0%, #1F2A36 60%, #2B3948 100%);
    color: #F6F3EE;
    padding: 2.75rem 1.25rem;
    border-bottom: 2px solid rgba(200, 168, 107, 0.35);
    text-align: center;
  }
  .route-hero-banner h1 {
    font-family: 'Playfair Display', 'Almarai', serif;
    font-size: clamp(1.85rem, 4vw, 2.75rem);
    color: #FFFFFF;
    margin: 0.4rem 0 0.75rem;
  }
  .route-hero-banner p {
    color: #CBD5E1;
    max-width: 42rem;
    margin: 0 auto;
    font-size: 0.98rem;
    line-height: 1.65;
  }

  .science-toc-bar {
    position: sticky;
    top: calc(var(--nsc-h-height, 52px) + 14px);
    z-index: 40;
    background: rgba(251, 250, 247, 0.92);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--nsc-border-light);
    padding: 0.65rem 1rem;
  }
  html.dark-mode .science-toc-bar {
    background: rgba(15, 23, 34, 0.92);
  }
  .science-toc-list {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.45rem;
  }
  .science-toc-pill {
    padding: 0.32rem 0.78rem;
    border-radius: var(--nsc-radius-pill);
    border: 1px solid var(--nsc-border-light);
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--nsc-ink-primary);
    text-decoration: none;
    transition: background-color 0.2s, border-color 0.2s;
  }
  .science-toc-pill:hover {
    background: rgba(174, 145, 100, 0.14);
    border-color: var(--nsc-border-strong);
  }

  .faq-toolbar {
    max-width: 48rem;
    margin: 0 auto 2rem;
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
  }
  .faq-search-input {
    width: 100%;
    padding: 0.85rem 1.15rem;
    border-radius: var(--nsc-radius-pill) !important;
    border: 1px solid var(--nsc-border-strong);
    background: var(--nsc-surface-light);
    color: var(--nsc-ink-primary);
    font-size: 0.95rem;
  }
  .faq-cat-pills {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }
  .faq-cat-pill {
    padding: 0.42rem 0.95rem;
    border-radius: var(--nsc-radius-pill);
    border: 1px solid var(--nsc-border-light);
    background: var(--nsc-surface-soft);
    color: var(--nsc-ink-primary);
    font-size: 0.78rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .faq-cat-pill.active,
  .faq-cat-pill:hover {
    background: #1F2A36;
    color: #E8C88A;
    border-color: #C8A86B;
  }

  /* ═══ PHARAONIC 3D FLIP TOURISM CARDS ═══ */
  .pharaonic-flip-card {
    flex: 0 0 310px;
    height: 430px;
    perspective: 1200px;
    scroll-snap-align: start;
    border-radius: 20px;
  }
  @media (min-width: 768px) {
    .pharaonic-flip-card {
      flex: 0 0 340px;
      height: 450px;
    }
  }
  .pharaonic-flip-inner {
    position: relative;
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .pharaonic-flip-card.is-flipped .pharaonic-flip-inner {
    transform: rotateY(180deg);
  }
  .pharaonic-face {
    position: absolute;
    inset: 0;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    border-radius: 20px;
    overflow: hidden;
    border: 1.5px solid rgba(200, 168, 107, 0.55);
    box-shadow: 0 16px 38px rgba(10, 13, 16, 0.35);
  }
  .pharaonic-front {
    background: #0F1722;
    cursor: pointer;
  }
  .pharaonic-front img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .pharaonic-back {
    transform: rotateY(180deg);
    background: linear-gradient(160deg, #0F1722 0%, #172334 100%);
    color: #F6F1E7;
    padding: 1.25rem 1.25rem 1.1rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .pharaonic-corner {
    position: absolute;
    width: 18px;
    height: 18px;
    z-index: 4;
    pointer-events: none;
    border-color: #C8A86B;
  }
  .pharaonic-corner.tl { top: 8px; left: 8px; border-top: 2px solid #C8A86B; border-left: 2px solid #C8A86B; border-top-left-radius: 6px; }
  .pharaonic-corner.tr { top: 8px; right: 8px; border-top: 2px solid #C8A86B; border-right: 2px solid #C8A86B; border-top-right-radius: 6px; }
  .pharaonic-corner.bl { bottom: 8px; left: 8px; border-bottom: 2px solid #C8A86B; border-left: 2px solid #C8A86B; border-bottom-left-radius: 6px; }
  .pharaonic-corner.br { bottom: 8px; right: 8px; border-bottom: 2px solid #C8A86B; border-right: 2px solid #C8A86B; border-bottom-right-radius: 6px; }

  .pharaonic-cartouche {
    display: inline-block;
    padding: 0.35rem 0.85rem;
    border-radius: 9999px;
    border: 1px solid rgba(200, 168, 107, 0.6);
    background: rgba(200, 168, 107, 0.12);
    color: #E8C88A;
    font-size: 0.82rem;
    font-weight: 700;
  }
  .pharaonic-facts {
    display: grid;
    gap: 0.55rem;
    margin: 0.75rem 0;
    text-align: start;
  }
  .pharaonic-facts dt {
    font-size: 0.66rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #C8A86B;
    font-weight: 700;
  }
  [dir="rtl"] .pharaonic-facts dt {
    text-transform: none;
    letter-spacing: 0;
    font-size: 0.72rem;
  }
  .pharaonic-facts dd {
    margin: 0.1rem 0 0;
    font-size: 0.77rem;
    line-height: 1.45;
    color: #F6F1E7;
  }
  .pharaonic-flip-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-top: 0.5rem;
    padding: 0.45rem 0.95rem;
    border-radius: 9999px;
    border: 1px solid #C8A86B;
    background: rgba(15, 23, 34, 0.88);
    color: #E8C88A;
    font-size: 0.74rem;
    font-weight: 700;
    cursor: pointer;
    width: max-content;
    transition: background-color 0.2s, color 0.2s;
  }
  .pharaonic-flip-btn:hover {
    background: #C8A86B;
    color: #0F1722;
  }
`;

fs.writeFileSync(path.join(ROOT, 'assets', 'site.css'), modernCss.trim() + '\n', 'utf8');

// 2. UPDATE assets/site.js (Pharaonic flip cards + FAQ search/filter + 31 Jan 2027 deadline parity)
let siteJs = fs.readFileSync(path.join(ROOT, 'assets', 'site.js'), 'utf8');

const oldGalleryStart = siteJs.search(/\(function\(\)\{\r?\n\s*const galleryData = \[/);
const oldGalleryEnd = siteJs.indexOf("lightbox.classList.add('open');");
if (oldGalleryStart !== -1 && oldGalleryEnd !== -1) {
  const afterTitleDesc = siteJs.indexOf("const title = card.querySelector('h3').textContent;", oldGalleryStart);
  const replacementGallery = `(function(){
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
    var title = card.querySelector('h3').textContent;`;
  siteJs = siteJs.slice(0, oldGalleryStart) + replacementGallery + siteJs.slice(afterTitleDesc + 'const title = card.querySelector(\'h3\').textContent;'.length);
}

// Add FAQ Live Search + Category Filter handler
if (!siteJs.includes('faqSearch')) {
  siteJs += `\n/* [faqFilterAndSearch] */\ntry {\n(function(){\n  var input = document.getElementById('faqSearch');\n  var pills = document.querySelectorAll('.faq-cat-pill');\n  var items = document.querySelectorAll('#faq details');\n  if (!input && !pills.length) return;\n  var activeCat = 'all';\n  function applyFaqFilter(){\n    var q = (input ? input.value : '').trim().toLowerCase();\n    items.forEach(function(d){\n      var txt = (d.textContent || '').toLowerCase();\n      var cat = d.getAttribute('data-faq-cat') || 'all';\n      var matchCat = (activeCat === 'all' || cat === activeCat);\n      var matchQ = (!q || txt.indexOf(q) !== -1);\n      d.style.display = (matchCat && matchQ) ? '' : 'none';\n    });\n  }\n  if (input) input.addEventListener('input', applyFaqFilter);\n  pills.forEach(function(p){\n    p.addEventListener('click', function(){\n      pills.forEach(function(b){ b.classList.remove('active'); });\n      p.classList.add('active');\n      activeCat = p.getAttribute('data-cat') || 'all';\n      applyFaqFilter();\n    });\n  });\n})();\n} catch (e) { console.warn('[NSC:faqFilter]', e); }\n`;
}

fs.writeFileSync(path.join(ROOT, 'assets', 'site.js'), siteJs, 'utf8');

// 3. POLISH ALL 12 HTML PAGES
const NAV_ROUTES = [
  { key: 'home', en: '/', ar: '/ar/', enLabel: 'Home', arLabel: 'الرئيسية' },
  { key: 'packages', en: '/packages/', ar: '/ar/packages/', enLabel: 'Packages', arLabel: 'الباقات' },
  { key: 'results', en: '/results/', ar: '/ar/results/', enLabel: 'Results', arLabel: 'النتائج' },
  { key: 'science', en: '/science/', ar: '/ar/science/', enLabel: 'Science', arLabel: 'العلم' },
  { key: 'journey', en: '/journey/', ar: '/ar/journey/', enLabel: 'Journey', arLabel: 'الرحلة' },
  { key: 'faq', en: '/faq/', ar: '/ar/faq/', enLabel: 'FAQ', arLabel: 'الأسئلة' }
];

const ROUTE_FILES = [
  { file: 'index.html', key: 'home', isAr: false },
  { file: 'packages/index.html', key: 'packages', isAr: false },
  { file: 'results/index.html', key: 'results', isAr: false },
  { file: 'science/index.html', key: 'science', isAr: false },
  { file: 'journey/index.html', key: 'journey', isAr: false },
  { file: 'faq/index.html', key: 'faq', isAr: false },
  { file: 'ar/index.html', key: 'home', isAr: true },
  { file: 'ar/packages/index.html', key: 'packages', isAr: true },
  { file: 'ar/results/index.html', key: 'results', isAr: true },
  { file: 'ar/science/index.html', key: 'science', isAr: true },
  { file: 'ar/journey/index.html', key: 'journey', isAr: true },
  { file: 'ar/faq/index.html', key: 'faq', isAr: true }
];

function buildHeaderNav(currentKey, isAr) {
  const links = NAV_ROUTES.map((r) => {
    const href = isAr ? r.ar : r.en;
    const label = isAr ? r.arLabel : r.enLabel;
    const currentAttr = r.key === currentKey ? ' aria-current="page"' : '';
    return `<a href="${href}" class="header-nav-link"${currentAttr}>${label}</a>`;
  }).join('');
  return `<nav class="header-nav" aria-label="${isAr ? 'التنقل الرئيسي' : 'Primary navigation'}">${links}</nav>`;
}

function buildRouteHero(key, isAr) {
  const copy = {
    packages: {
      en: { eye: 'Transparent Pricing & Calculators', h1: 'Dental Implant Packages & Savings', p: 'Three clear clinical tiers with written warranties, Implant Passport, and zero hidden fees.' },
      ar: { eye: 'الأسعار والباقات وحاسبة التوفير', h1: 'باقات زراعة الأسنان والأسعار الشفافة', p: 'ثلاثة مستويات علاجية واضحة بضمان مكتوب وجواز زراعة دولي وبدون أي رسوم خفية.' }
    },
    results: {
      en: { eye: 'Documented Outcomes', h1: 'Clinical Cases & Patient Stories', p: 'Inspect decoupled before/after intraoral cases alongside verified Gulf and international patient reviews.' },
      ar: { eye: 'نتائج موثقة بشفافية', h1: 'الحالات السريرية وقصص المرضى', p: 'تصفح حالات قبل وبعد السريرية المنفصلة عن شهادات المرضى الموثقة من دول الخليج.' }
    },
    science: {
      en: { eye: 'Clinical Governance', h1: 'Implant Science, Systems & Warranties', p: 'Swiss Straumann & Nobel Biocare engineering, 3D CBCT guided surgery, and written lifetime protection.' },
      ar: { eye: 'المعايير الطبية الصارمة', h1: 'العلم السريري وأنظمة الزراعة والضمانات', p: 'زرعات شتراومان ونوبل السويسرية، التخطيط الرقمي ثلاثي الأبعاد، وجواز الزراعة الموثق.' }
    },
    journey: {
      en: { eye: 'Cairo VIP Concierge', h1: 'Your Treatment Journey & Comfort', p: 'From airport pickup and IV sedation comfort to recovery timelines and optional Pharaonic day tours.' },
      ar: { eye: 'تجربة علاجية متكاملة', h1: 'رحلة المريض في القاهرة والسياحة العلاجية', p: 'من الاستقبال الخاص والتهدئة المريحة إلى الجدول الزمني للنهاية وجولات مصر التاريخية.' }
    },
    faq: {
      en: { eye: 'Clear Answers', h1: 'Frequently Asked Questions', p: 'Search or filter answers on clinical safety, implant brands, timelines, warranties, and payments.' },
      ar: { eye: 'إجابات واضحة ومباشرة', h1: 'الأسئلة الشائعة حول العلاج في القاهرة', p: 'ابحث أو صفّ الإجابات حول الأمان الطبي، الزرعات، المدة الزمنية، الضمان، وطرق الدفع.' }
    }
  };
  const c = copy[key]?.[isAr ? 'ar' : 'en'];
  if (!c) return '';
  return `<section class="route-hero-banner"><div class="container"><p class="eyebrow eyebrow-light">${c.eye}</p><h1>${c.h1}</h1><p>${c.p}</p></div></section>`;
}

function buildScienceToc(isAr) {
  const items = isAr ? [
    ['#science', 'لماذا نايل سمايل'],
    ['#implant-systems', 'أنظمة الزراعة'],
    ['#technology-stack', 'التقنيات الرقمية'],
    ['#clinical-protocol', 'البروتوكول الجراحي'],
    ['#warranty-truth', 'الضمان المكتوب'],
    ['#implant-passport', 'جواز الزراعة']
  ] : [
    ['#science', 'Clinical Rigor'],
    ['#implant-systems', 'Implant Systems'],
    ['#technology-stack', '3D Tech Stack'],
    ['#clinical-protocol', 'Clinical Protocol'],
    ['#warranty-truth', 'Warranty Truth'],
    ['#implant-passport', 'Implant Passport']
  ];
  return `<div class="science-toc-bar"><div class="science-toc-list">${items.map(([href, label]) => `<a href="${href}" class="science-toc-pill">${label}</a>`).join('')}</div></div>`;
}

function buildFaqToolbar(isAr) {
  const placeholder = isAr ? 'ابحث في الأسئلة الشائعة (مثل: الضمان، الأشعة، الدفع)...' : 'Search FAQs (e.g., warranty, CBCT, sedation, payment)...';
  const cats = isAr ? [
    ['all', 'الكل'],
    ['safety', 'الأمان والزراعة'],
    ['pricing', 'الأسعار والدفع'],
    ['travel', 'السفر والنقاهة']
  ] : [
    ['all', 'All Topics'],
    ['safety', 'Safety & Implants'],
    ['pricing', 'Pricing & Payment'],
    ['travel', 'Travel & Recovery']
  ];
  return `<div class="faq-toolbar">
    <input type="search" id="faqSearch" class="faq-search-input" placeholder="${placeholder}" aria-label="${placeholder}">
    <div class="faq-cat-pills">${cats.map(([cat, lbl], i) => `<button type="button" class="faq-cat-pill${i === 0 ? ' active' : ''}" data-cat="${cat}">${lbl}</button>`).join('')}</div>
  </div>`;
}

for (const r of ROUTE_FILES) {
  const filePath = path.join(ROOT, r.file);
  let html = fs.readFileSync(filePath, 'utf8');

  // Bump CSS/JS cache-busters
  html = html
    .replace(/header\.css\?v=[^"]*/g, 'header.css?v=20261223-4')
    .replace(/assets\/site\.css\?v=[^"]*/g, 'assets/site.css?v=20261223-3')
    .replace(/assets\/site\.js\?v=[^"]*/g, 'assets/site.js?v=20261223-3');

  // 1. Add body.is-subpage on subpages
  if (r.key !== 'home') {
    html = html.replace(/<body([^>]*)>/, (m, attrs) => attrs.includes('class=') ? m : '<body class="is-subpage">');
  }

  // 2. Insert 6 route links inside <header> and remove duplicate subpage <nav> under header
  html = html.replace(/<nav class="header-nav"[\s\S]*?<\/nav>/g, '');
  html = html.replace(/<div class="header-actions">/, `${buildHeaderNav(r.key, r.isAr)}\n    <div class="header-actions">`);
  html = html.replace(/<nav aria-label="(?:Section navigation|تصفح الأقسام)"[\s\S]*?<\/nav>/g, '');

  // 3. Fix Hero CTA container & AR Hero scope clarity & 31 Jan 2027 deadline
  if (r.key === 'home') {
    html = html.replace(
      /<div class="flex flex-col sm:flex-row gap-3 justify-center" style="max-width:(?:34|48)rem;margin:0 auto">/,
      '<div class="hero-cta-group">'
    );
    html = html.replace(/End of Month/g, '31 Jan 2027').replace(/نهاية الشهر الحالي/g, '31 يناير 2027');

    if (r.isAr) {
      html = html.replace(
        /في القاهرة <span class="gold-text">43,000 ريال<\/span> لنفس الزرعات السويسرية/,
        'في القاهرة <span class="gold-text">43,000 ريال — فكين كاملين سويسري</span>'
      );
      html = html.replace(
        /الفك الكامل All-on-4 من <span class="gold-text">16,800 ريال<\/span>/,
        'الفك الواحد All-on-4 كوري من <span class="gold-text">16,800 ريال</span>'
      );
    }
  }

  // 4. Replace Fake X-Ray Upload Affordance in #consult Step 4 (EN & AR)
  if (r.isAr) {
    html = html.replace(
      /<p class="text-nile-gold-bright[^"]*">4\. إرفاق الأشعة المقطعية أو البانوراما \(اختياري\)<\/p>[\s\S]*?<div style="padding:1\.5rem;border:2px dashed[\s\S]*?<\/div>/,
      `<p class="text-nile-gold-bright text-xs uppercase tracking-widest font-semibold mb-3">4. إرسال الأشعة عبر الواتساب بعد الإرسال</p>
        <div class="whatsapp-handoff-card">
          <div class="whatsapp-handoff-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          </div>
          <div>
            <p class="whatsapp-handoff-title">إرسال الأشعة بخصوصية تامة عبر واتساب</p>
            <p class="whatsapp-handoff-desc">لا يلزم رفع ملفات هنا — فور إرسال النموذج تُفتح محادثة واتساب مباشرة مع المنسق الطبي لإرفاق الأشعة المقطعية أو البانوراما.</p>
          </div>
        </div>`
    );
  } else {
    html = html.replace(
      /<p class="text-nile-gold-bright[^"]*">4\. Upload your X-ray \/ CBCT \(optional\)<\/p>[\s\S]*?<div style="padding:1\.5rem;border:2px dashed[\s\S]*?<\/div>/,
      `<p class="text-nile-gold-bright text-xs uppercase tracking-widest font-semibold mb-3">4. Send X-Ray / CBCT Privately on WhatsApp</p>
        <div class="whatsapp-handoff-card">
          <div class="whatsapp-handoff-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
          </div>
          <div>
            <p class="whatsapp-handoff-title">Private WhatsApp Handoff</p>
            <p class="whatsapp-handoff-desc">No file upload required here — after submitting, WhatsApp opens directly with your case summary so you can attach your X-ray or CBCT scan privately.</p>
          </div>
        </div>`
    );
  }

  // 5. Round remaining inline border-radius:2px/4px boxes
  html = html
    .replace(/border-radius:4px/g, 'border-radius:16px')
    .replace(/border-radius:2px/g, 'border-radius:12px');

  // 6. Route-specific distinct layouts (remove previous injections first for idempotency)
  html = html
    .replace(/<section class="route-hero-banner">[\s\S]*?<\/section>/g, '')
    .replace(/<div class="science-toc-bar">[\s\S]*?<\/div><\/div>/g, '')
    .replace(/<div class="faq-toolbar">[\s\S]*?<\/div>\s*<\/div>/g, '');

  if (r.key !== 'home') {
    let inject = buildRouteHero(r.key, r.isAr);
    if (r.key === 'science') inject += '\n' + buildScienceToc(r.isAr);
    html = html.replace('<main id="main">', `<main id="main">\n${inject}`);
  }

  if (r.key === 'faq') {
    const toolbar = buildFaqToolbar(r.isAr);
    html = html.replace(/<details(?![^>]*data-faq-cat)/g, '<details data-faq-cat="safety"');
    html = html.replace(/(<section id="faq"[\s\S]*?<div class="container-narrow">[\s\S]*?<\/div>\s*\n)/, `$1\n${toolbar}\n`);
  }

  fs.writeFileSync(filePath, html, 'utf8');
}

console.log('Phase 3 polish applied cleanly across all 12 routes + assets/site.css + assets/site.js.');
