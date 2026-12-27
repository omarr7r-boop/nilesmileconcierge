(function () {
  'use strict';

  const isArabic = document.documentElement.lang === 'ar';
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  const scrim = document.getElementById('navScrim');
  const closeButton = document.getElementById('drawerClose');
  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  if (header) {
    const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }

  if (menuToggle && drawer && scrim) {
    let lastFocused = null;
    const setDrawerState = (open, restoreFocus = false) => {
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open
        ? (isArabic ? 'إغلاق قائمة التنقل' : 'Close navigation menu')
        : (isArabic ? 'فتح قائمة التنقل' : 'Open navigation menu'));
      drawer.classList.toggle('is-open', open);
      scrim.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('drawer-open', open);
      if (open) {
        lastFocused = document.activeElement;
        drawer.removeAttribute('inert');
        window.requestAnimationFrame(() => drawer.querySelector(focusableSelector)?.focus({ preventScroll: true }));
      } else {
        drawer.setAttribute('inert', '');
        if (restoreFocus) (lastFocused || menuToggle).focus({ preventScroll: true });
      }
    };

    menuToggle.addEventListener('click', () => setDrawerState(menuToggle.getAttribute('aria-expanded') !== 'true'));
    closeButton?.addEventListener('click', () => setDrawerState(false, true));
    scrim.addEventListener('click', () => setDrawerState(false, true));
    drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setDrawerState(false)));
    document.addEventListener('keydown', (event) => {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerState(false, true);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = Array.from(drawer.querySelectorAll(focusableSelector)).filter((item) => item.offsetParent !== null || item === document.activeElement);
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault();
        items[0].focus();
      }
    });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', (event) => {
      if (event.matches && menuToggle.getAttribute('aria-expanded') === 'true') setDrawerState(false);
    });
  }

  const form = document.getElementById('consultForm');
  if (form) {
    form.hidden = false;
    const status = document.getElementById('formStatus');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const values = new FormData(form);
      const get = (key) => String(values.get(key) || '').trim();
      const fields = isArabic
        ? [['الاسم', 'firstName'], ['رقم واتساب للتواصل', 'whatsapp'], ['البريد الإلكتروني', 'email'], ['بلد الإقامة', 'country'], ['موضوع الاستفسار', 'interest'], ['السؤال', 'message']]
        : [['Name', 'firstName'], ['WhatsApp number', 'whatsapp'], ['Email', 'email'], ['Country', 'country'], ['Enquiry topic', 'interest'], ['Question', 'message']];
      const lines = [isArabic ? 'استفسار إلى مؤسسة نايل سمايل الطبية الدولية' : 'Enquiry to Nile Smile International Medical Institution', ''];
      fields.forEach(([label, key]) => {
        const value = get(key);
        if (value) lines.push(label + ': ' + value);
      });
      lines.push('', isArabic ? 'أختار إرسال هذه الرسالة عبر واتساب.' : 'I choose to send this message through WhatsApp.');
      const url = 'https://wa.me/201503308333?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener,noreferrer');

      if (status) {
        status.hidden = false;
        status.replaceChildren(document.createTextNode(isArabic
          ? 'أُعدّت مسودة واتساب. يرجى فتحها ومراجعتها قبل إرسالها. '
          : 'A WhatsApp draft is ready. Review it before sending. '));
        const fallbackLink = document.createElement('a');
        fallbackLink.href = url;
        fallbackLink.target = '_blank';
        fallbackLink.rel = 'noopener noreferrer';
        fallbackLink.textContent = isArabic ? 'فتح مسودة واتساب' : 'Open WhatsApp draft';
        status.append(fallbackLink);
        status.focus({ preventScroll: true });
      }
    });
  }
}());
