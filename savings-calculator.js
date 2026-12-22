(function () {
  var root = document.getElementById('savings-calculator');
  if (!root) return;
  var sel = document.getElementById('scTreatment');
  var qty = document.getElementById('scQty');
  var outGulf = document.getElementById('scGulf');
  var outCairo = document.getElementById('scCairo');
  var outSave = document.getElementById('scSavings');
  var cta = document.getElementById('scCta');
  if (!sel || !qty || !outGulf || !outCairo || !outSave || !cta) return;

  var isAR = (document.documentElement.lang || '').toLowerCase().indexOf('ar') === 0;
  var WA = 'https://wa.me/201503308333?text=';

  function fmt(n) {
    var s = Math.round(n).toLocaleString('en-US');
    return isAR ? s + ' ريال' : '$' + s;
  }

  function readQty() {
    var q = parseInt(qty.value, 10);
    if (isNaN(q) || q < 1) q = 1;
    if (q > 32) q = 32;
    return q;
  }

  function update() {
    var opt = sel.options[sel.selectedIndex];
    if (!opt) return;
    var gulf = (parseFloat(opt.getAttribute('data-gulf')) || 0) * readQty();
    var cairo = (parseFloat(opt.getAttribute('data-cairo')) || 0) * readQty();
    var save = gulf - cairo;
    var pct = gulf > 0 ? Math.round((save / gulf) * 100) : 0;
    outGulf.textContent = fmt(gulf);
    outCairo.textContent = fmt(cairo);
    outSave.textContent = fmt(save) + ' (' + pct + '%)';
    var label = (opt.textContent || '').trim();
    var q = readQty();
    var msg = isAR
      ? 'مرحباً نايل سمايل، أرغب بعرض سعر لـ ' + q + ' × ' + label + '. سعر الخليج ' + fmt(gulf) + '، سعر القاهرة ' + fmt(cairo) + '، التوفير التقديري ' + fmt(save) + '.'
      : 'Hi Nile Smile, I would like a quote for ' + q + ' x ' + label + '. Gulf price ' + fmt(gulf) + ', Cairo price ' + fmt(cairo) + ', estimated savings ' + fmt(save) + '.';
    cta.href = WA + encodeURIComponent(msg);
  }

  function clamp() {
    var q = readQty();
    if (String(q) !== qty.value) qty.value = q;
    update();
  }

  sel.addEventListener('change', update);
  qty.addEventListener('input', update);
  qty.addEventListener('change', clamp);
  update();
})();
