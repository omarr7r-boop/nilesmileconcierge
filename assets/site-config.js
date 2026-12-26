/* Canonical public offer and policy values. Keep static HTML fallbacks aligned. */
(function (root) {
  'use strict';

  root.NSC_SITE_CONFIG = Object.freeze({
    currency: Object.freeze({
      usdToSar: 3.76,
      sarRounding: 50,
      disclaimerEn: 'SAR estimates use a fixed reference rate of 1 USD = 3.76 SAR; final clinical quotes are confirmed in writing.',
      disclaimerAr: 'تُحتسب تقديرات الريال على أساس سعر مرجعي ثابت: 1 USD = 3.76 SAR؛ ويُعتمد السعر النهائي كتابياً بعد التقييم السريري.'
    }),
    tiers: Object.freeze({
      essential: Object.freeze({ nameEn: 'Essential', nameAr: 'الباقة الأساسية', brands: ['Osstem', 'Dentium'], region: 'Korean' }),
      premium: Object.freeze({ nameEn: 'Premium', nameAr: 'الباقة المتميزة', brands: ['Bego', 'Camlog', 'Anthogyr'], region: 'European' }),
      signature: Object.freeze({ nameEn: 'Signature / Top Tier', nameAr: 'باقة النخبة سيجنتشر', brands: ['Straumann', 'Nobel Biocare', 'Zimmer'], region: 'Swiss/US' })
    }),
    prices: Object.freeze({
      premiumEuropeanAllOn6: Object.freeze({ sar: 43000, usd: 11490 }),
      rescueAssessment: Object.freeze({ usd: 250, sar: 950, creditedTowardTreatment: true }),
      implantRescuePremium: Object.freeze({ foundingUsd: 7990, standardUsd: 10990 }),
      clearAlignersPremium: Object.freeze({ fromUsd: 2500, toUsd: 4200, after3dScan: true }),
      singleImplantCompleteSignatureUsd: null
    }),
    // Pricing decision aid only; do not activate these Safe-Margin figures until signed B2B clinic quotes are approved.
    // TODO: Confirm the final clear-aligner B2B clinic quote before enabling the quoted range as a locked price.
    pricingToggle: Object.freeze({
      currentFoundingPricesRemainLive: true,
      recommendedSafeMargin: Object.freeze({ singleCoreUsd: 950, allOn4CoreUsd: 6900, allOn4SignatureUsd: 9200, dualArchAllOn4Usd: 12800 })
    }),
    hotelAddOns: Object.freeze([
      Object.freeze({ category: '3-star', nights: 10, usd: 700, sar: 2600 }),
      Object.freeze({ category: '4-star', nights: 10, usd: 1200, sar: 4500 }),
      Object.freeze({ category: '5-star', nights: 10, usd: 2500, sar: null }),
      Object.freeze({ category: '5-star Suite', nights: 10, usd: 4500, sar: null })
    ]),
    refund: Object.freeze({
      clinicallyIneligiblePercent: 100,
      cancellationDaysBeforeArrival: 30,
      cancellationRefundPercent: 90,
      adminFeePercent: 10,
      en: '100% refund if clinically ineligible after review; 90% refund when cancelled 30 or more days before arrival (10% administration fee).',
      ar: 'استرداد 100% إذا تبيّن بعد المراجعة عدم الأهلية السريرية؛ واسترداد 90% عند الإلغاء قبل الوصول بـ30 يوماً أو أكثر (رسوم إدارية 10%).'
    }),
    clinical: Object.freeze({
      diabetesHbA1cMaxExclusive: 7.0,
      survival: Object.freeze({ straumann10Year: '98.0%', nobelImplantRange: '95%–98.8%', osstem10Year: '94.8%', osstem5Year: '98.3%' }),
      periImplantitis: Object.freeze({ metaAnalysisBaseline: '9.6%', maintainedStudy: '18%', noMaintenanceStudy: '43.9%' })
    }),
    upload: Object.freeze({
      // Intentionally blank until the production Worker, Turnstile site key, and storage secrets are provisioned.
      workerUrl: '',
      turnstileSiteKey: '',
      whatsappUrl: 'https://wa.me/201503308333'
    })
  });
  if (root.document) {
    root.document.documentElement.dataset.nscConfig = 'ready';
    root.document.documentElement.style.setProperty('--nsc-usd-to-sar', '3.76');
  }
})(typeof window !== 'undefined' ? window : globalThis);