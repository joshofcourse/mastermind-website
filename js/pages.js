// Page picker — a prototype helper, not part of the final site.
// A small button in the bottom-left corner that lists every page so you can
// jump between them. To remove it, delete this file and its <script> tag.
(function () {
  var PAGES = [
    ['index.html', 'Home'],
    ['company.html', 'Company'],
    ['frameworks.html', 'Frameworks'],
    ['framework-detail.html', 'Framework detail'],
    ['training.html', 'Training'],
    ['news.html', 'News'],
    ['news-article.html', 'News article'],
    ['contact.html', 'Contact'],
    ['quality.html', 'Quality (terms template)'],
    ['appeals.html', 'Appeals & complaints'],
    ['terms.html', 'Terms'],
    ['privacy.html', 'Privacy'],
    ['responsible-ai.html', 'Responsible AI'],
    ['styleguide.html', 'Styleguide']
  ];
  var here = location.pathname.split('/').pop() || 'index.html';

  var style = document.createElement('style');
  style.textContent = [
    '.mm-pages{position:fixed;left:16px;bottom:16px;z-index:2147483002;font:600 13px/1 "Staff",Arial,sans-serif;text-transform:uppercase;}',
    '.mm-pages__btn{display:flex;align-items:center;gap:8px;background:#15161a;color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:100px;padding:10px 14px;cursor:pointer;font:inherit;text-transform:inherit;box-shadow:0 4px 16px rgba(0,0,0,.35);}',
    '.mm-pages__btn i{display:block;width:0;height:0;border:4px solid transparent;border-top:0;border-bottom:5px solid currentColor;transition:transform .2s;}',
    '.mm-pages.is-open .mm-pages__btn i{transform:rotate(180deg);}',
    '.mm-pages__list{position:absolute;left:0;bottom:calc(100% + 8px);min-width:230px;margin:0;padding:6px;list-style:none;background:#15161a;border:1px solid rgba(255,255,255,.35);box-shadow:0 8px 30px rgba(0,0,0,.45);display:none;}',
    '.mm-pages.is-open .mm-pages__list{display:block;}',
    '.mm-pages__list a{display:block;padding:10px 12px;color:#fff;text-decoration:none;white-space:nowrap;}',
    '.mm-pages__list a:hover,.mm-pages__list a:focus-visible{background:rgba(255,255,255,.12);outline:none;}',
    '.mm-pages__list a[aria-current="page"]{background:#fff;color:#15161a;}',
    '.mm-pages__list li.is-rule{border-top:1px solid rgba(255,255,255,.25);margin-top:6px;padding-top:6px;}',
    '.mm-pages__item{display:block;width:100%;padding:10px 12px;background:none;border:0;color:#fff;font:inherit;text-transform:inherit;text-align:left;cursor:pointer;white-space:nowrap;}',
    '.mm-pages__item:hover{background:rgba(255,255,255,.12);}',
    '.mm-pages__noise{position:absolute;left:0;bottom:calc(100% + 8px);width:320px;padding:16px;background:#15161a;border:1px solid rgba(255,255,255,.35);box-shadow:0 8px 30px rgba(0,0,0,.45);display:none;color:#fff;}',
    '.mm-pages.is-noise .mm-pages__noise{display:block;}',
    '.mm-pages__row{display:grid;grid-template-columns:78px 1fr 48px;align-items:center;gap:10px;margin-bottom:12px;font-size:11px;}',
    '.mm-pages__row input[type=range]{width:100%;accent-color:#ff5a1f;}',
    '.mm-pages__row select{grid-column:2 / 4;background:#fff;color:#15161a;border:0;border-radius:4px;padding:6px;font:400 13px "Staff",Arial,sans-serif;text-transform:none;}',
    '.mm-pages__row output{text-align:right;font-weight:400;opacity:.8;text-transform:none;}',
    '.mm-pages__checks{display:flex;gap:18px;margin:4px 0 14px;font-size:11px;}',
    '.mm-pages__checks label{display:flex;align-items:center;gap:6px;cursor:pointer;}',
    '.mm-pages__foot{display:flex;gap:8px;align-items:center;}',
    '.mm-pages__foot button{border:1px solid #fff;background:transparent;color:#fff;border-radius:4px;padding:6px 10px;font:600 11px/1 "Staff",Arial,sans-serif;text-transform:uppercase;cursor:pointer;}',
    '.mm-pages__foot button:first-child{background:#ff5a1f;border-color:#ff5a1f;}',
    '.mm-pages__foot span{font-size:10px;font-weight:400;opacity:.7;text-transform:none;}',
    '@media print{.mm-pages{display:none;}}'
  ].join('');
  document.head.appendChild(style);

  var wrap = document.createElement('div'); wrap.className = 'mm-pages';
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mm-pages__btn';
  btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Choose a page');
  btn.innerHTML = '<span>Pages</span><i aria-hidden="true"></i>';
  var list = document.createElement('ul'); list.className = 'mm-pages__list';
  PAGES.forEach(function (p) {
    var li = document.createElement('li'), a = document.createElement('a');
    if (p[0] === 'styleguide.html') li.className = 'is-rule';
    a.href = p[0]; a.textContent = p[1];
    if (p[0] === here) a.setAttribute('aria-current', 'page');
    li.appendChild(a); list.appendChild(li);
  });
  // ---- Noise panel: a menu item that opens sliders for the grain (js/noise.js) ----
  var noisePanel = null;
  function buildNoisePanel() {
    var api = window.MastermindNoise; if (!api) return null;
    var p = document.createElement('div'); p.className = 'mm-pages__noise';
    var syncers = [];
    function row(label) { var r = document.createElement('label'); r.className = 'mm-pages__row'; var n = document.createElement('span'); n.textContent = label; r.appendChild(n); p.appendChild(r); return r; }
    function slider(label, key, min, max, step, unit) {
      var r = row(label), input = document.createElement('input'), out = document.createElement('output');
      input.type = 'range'; input.min = min; input.max = max; input.step = step;
      function show() { var v = api.get()[key]; input.value = v; out.textContent = v + unit; }
      input.addEventListener('input', function () { api.set(key, parseFloat(input.value)); out.textContent = input.value + unit; });
      r.appendChild(input); r.appendChild(out); syncers.push(show); show();
    }
    slider('Amount', 'amount', 0, 100, 1, '%');
    slider('Grain size', 'size', 0.25, 6, 0.25, '×');
    slider('Contrast', 'contrast', 5, 100, 5, '%');
    slider('Blur', 'blur', 0, 4, 0.1, 'px');
    slider('Speed', 'fps', 1, 30, 1, ' fps');
    var br = row('Blend'), select = document.createElement('select');
    ['overlay', 'soft-light', 'hard-light', 'multiply', 'screen', 'color-dodge', 'difference', 'normal'].forEach(function (m) { var o = document.createElement('option'); o.value = o.textContent = m; select.appendChild(o); });
    select.addEventListener('change', function () { api.set('blend', select.value); });
    br.appendChild(select); syncers.push(function () { select.value = api.get().blend; }); select.value = api.get().blend;
    var checks = document.createElement('div'); checks.className = 'mm-pages__checks';
    [['Animate', 'animate'], ['Coloured', 'colour']].forEach(function (c) {
      var l = document.createElement('label'), box = document.createElement('input'); box.type = 'checkbox'; box.checked = !!api.get()[c[1]];
      box.addEventListener('change', function () { api.set(c[1], box.checked); });
      l.appendChild(box); l.appendChild(document.createTextNode(c[0])); checks.appendChild(l); syncers.push(function () { box.checked = !!api.get()[c[1]]; });
    });
    p.appendChild(checks);
    var foot = document.createElement('div'); foot.className = 'mm-pages__foot';
    var copy = document.createElement('button'), reset = document.createElement('button'), msg = document.createElement('span');
    copy.type = reset.type = 'button'; copy.textContent = 'Copy values'; reset.textContent = 'Reset';
    copy.addEventListener('click', function () { var text = 'noise: ' + JSON.stringify(api.get()); function done() { msg.textContent = 'Copied.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { msg.textContent = text; }); else msg.textContent = text; });
    reset.addEventListener('click', function () { api.reset(); syncers.forEach(function (f) { f(); }); msg.textContent = 'Back to defaults.'; });
    foot.appendChild(copy); foot.appendChild(reset); foot.appendChild(msg); p.appendChild(foot);
    return p;
  }
  var noiseLi = document.createElement('li'); noiseLi.className = 'is-rule';
  var noiseBtn = document.createElement('button'); noiseBtn.type = 'button'; noiseBtn.className = 'mm-pages__item'; noiseBtn.textContent = 'Noise settings';
  noiseBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (!noisePanel) { noisePanel = buildNoisePanel(); if (!noisePanel) return; wrap.insertBefore(noisePanel, list); }
    var open = !wrap.classList.contains('is-noise'); wrap.classList.toggle('is-noise', open); wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false');
  });
  noiseLi.appendChild(noiseBtn); list.appendChild(noiseLi);

  wrap.appendChild(list); wrap.appendChild(btn); document.body.appendChild(wrap);

  function set(open) { wrap.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  btn.addEventListener('click', function () { wrap.classList.remove('is-noise'); set(!wrap.classList.contains('is-open')); });
  document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) { set(false); wrap.classList.remove('is-noise'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
