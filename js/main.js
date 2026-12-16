// Mastermind — Website Phase 1. Plain JS, no dependencies.

// Nav: collapse to the small pill once the page has scrolled; CSS handles the
// animation and the hover-to-open.
(function () {
  var nav = document.querySelector('[data-nav]');
  if (!nav) return;
  var footer = document.querySelector('[data-footer]');
  var bar = nav.querySelector('.nav__bar');
  var GAP = 24;   // space kept between the nav and the footer
  function update() {
    // Collapse once half a viewport height has been scrolled.
    nav.classList.toggle('is-collapsed', window.scrollY > window.innerHeight * 0.5);
    // The nav belongs to the page content: when the footer arrives it is pushed
    // up and scrolls away with the content, staying GAP px above the footer.
    var shift = 0;
    if (footer && bar) {
      var navBottom = bar.offsetTop + bar.offsetHeight;
      shift = Math.min(0, footer.getBoundingClientRect().top - GAP - navBottom);
    }
    nav.style.transform = shift ? 'translateY(' + shift.toFixed(1) + 'px)' : '';
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();

// Footer clock: live Atlanta time.
(function () {
  var el = document.querySelector('[data-clock]');
  if (!el) return;
  var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  function tick() { el.textContent = fmt.format(new Date()); }
  tick();
  setInterval(tick, 1000);
})();

// News: filter rows by category.
(function () {
  var buttons = document.querySelectorAll('[data-filter]');
  var rows = document.querySelectorAll('[data-cat]');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      buttons.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var f = b.dataset.filter;
      rows.forEach(function (r) { r.hidden = f !== 'All' && r.dataset.cat !== f; });
    });
  });
})();

// Contact form: no backend yet, so just acknowledge the submit.
(function () {
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelector('[data-form-status]').hidden = false;
  });
})();

// Bio cards: clicking a card opens the bio modal, filled from that card.
(function () {
  var modal = document.querySelector('[data-bio-modal]');
  if (!modal || !modal.showModal) return;
  var name = modal.querySelector('[data-bio-name]');
  var role = modal.querySelector('[data-bio-role]');
  var text = modal.querySelector('[data-bio-text]');
  var link = modal.querySelector('[data-bio-link]');
  document.querySelectorAll('[data-bio]').forEach(function (card) {
    card.addEventListener('click', function () {
      name.textContent = card.dataset.name;
      role.textContent = card.dataset.role;
      text.textContent = card.querySelector('.bio-card__bio').textContent;
      link.href = card.dataset.linkedin || '#';
      link.setAttribute('aria-label', card.dataset.name + ' on LinkedIn');
      modal.showModal();
    });
  });
  modal.querySelector('[data-bio-close]').addEventListener('click', function () { modal.close(); });
  // Click on the backdrop (outside the square) closes it.
  modal.addEventListener('click', function (e) { if (e.target === modal) {
    var r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
  } });
})();

// Footer wordmark: a stack of logo bands that close one after another as you
// scroll to the bottom of the page, leaving a single logo. Each band is a div
// with overflow hidden, and a thin line of footer colour always stays between
// bands until one is gone. The fan is built here, so its length is set by BANDS.
(function () {
  var wrap = document.querySelector('[data-footer]');
  if (!wrap) return;
  var footer = wrap.querySelector('.footer');
  var stack = wrap.querySelector('.wm-stack');
  if (!footer || !stack) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var RATIO = 18.7256 / 282.349;   // wordmark height / width
  var GAP = 0.1;                   // thin line between bands, as a share of logo height (never wider)
  var BANDS = 13;                  // how many bands the fan opens with; more bands = a longer animation
  var STAGGER = 0.55;              // how much later the lowest band starts closing
  // Rebuild the fan with BANDS slices of the logo, each a little taller than the
  // one above, coloured in steps from purple (top) to teal (the final logo).
  var template = stack.querySelector('.wm-stack__layer:last-of-type');
  var defs = stack.querySelector('defs');
  Array.prototype.slice.call(stack.querySelectorAll('.wm-stack__layer')).forEach(function (el) { if (el !== template) el.remove(); });
  var P = [149, 66, 255], T = [67, 255, 214], NS = 'http://www.w3.org/2000/svg';
  function mix(t) { return 'rgb(' + P.map(function (c, k) { return Math.round(c + (T[k] - c) * t); }).join(',') + ')'; }
  var upper = [], fractions = [];
  for (var b = 0; b < BANDS; b++) {
    var grad = document.createElementNS(NS, 'linearGradient');
    grad.setAttribute('id', 'wm-b' + b); grad.setAttribute('x1', 0); grad.setAttribute('y1', 0); grad.setAttribute('x2', 0); grad.setAttribute('y2', 1);
    [[0, b / BANDS], [1, (b + 1) / BANDS]].forEach(function (stop) { var st = document.createElementNS(NS, 'stop'); st.setAttribute('offset', stop[0]); st.setAttribute('stop-color', mix(stop[1])); grad.appendChild(st); });
    defs.appendChild(grad);
    var layer = b === BANDS - 1 ? template : template.cloneNode(true);
    layer.querySelector('use').setAttribute('fill', 'url(#wm-b' + b + ')');
    if (layer !== template) { stack.insertBefore(layer, template); upper.push(layer); fractions.push(0.18 + 0.82 * (b / (BANDS - 1))); }
  }
  var h = 0, spreadPx = 0, ticking = false;

  footer.classList.add('is-scrolly');

  function measure() {
    h = stack.clientWidth * RATIO;
    spreadPx = fractions.reduce(function (sum, f) { return sum + (f + GAP) * h; }, 0);
    footer.style.setProperty('--h', h + 'px');
    footer.style.setProperty('--spread', (spreadPx / h).toFixed(4));
    stack.style.setProperty('--spread', (spreadPx / h).toFixed(4));
    // The footer lifts by spreadPx as the bands close, so the page ends that much sooner.
    wrap.style.height = Math.max(0, footer.offsetHeight - spreadPx) + 'px';
    update();
  }
  function update() {
    ticking = false;
    var r = wrap.getBoundingClientRect();
    var p = (window.innerHeight - r.top) / Math.max(1, r.height);
    p = Math.min(1, Math.max(0, p));
    var open = 0;
    upper.forEach(function (el, i) {
      var start = STAGGER * (i / Math.max(1, upper.length - 1));
      var q = Math.min(1, Math.max(0, (p - start) / (1 - STAGGER)));
      var bandH = fractions[i] * h * (1 - q);
      var gap = Math.min(GAP * h, bandH);          // thin line, until the band is nearly gone
      el.style.height = bandH.toFixed(2) + 'px';
      el.style.marginBottom = gap.toFixed(2) + 'px';
      open += bandH + gap;
    });
    footer.style.setProperty('--lift', (spreadPx - open).toFixed(2) + 'px');
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  measure();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  window.addEventListener('load', measure);
})();

// Pinned sideways sections ([data-pin]): the section sticks to the screen while
// its track scrolls horizontally, and the page carries on once the last item is in.
(function () {
  var sections = document.querySelectorAll('[data-pin]');
  if (!sections.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  sections.forEach(function (section) {
    var viewport = section.querySelector('[data-pin-viewport]');
    var track = section.querySelector('[data-pin-track]');
    var bar = section.querySelector('[data-pin-bar]');
    var distance = 0, pinned = false, ticking = false;

    function measure() {
      var canPin = !reduce.matches && window.innerWidth >= 900 && window.innerHeight >= 600;
      section.classList.remove('is-pinned');
      section.style.removeProperty('--pin-h');
      viewport.scrollLeft = 0;
      distance = Math.max(0, track.scrollWidth - viewport.clientWidth);
      pinned = canPin && distance > 0;
      if (pinned) {
        section.classList.add('is-pinned');
        section.style.setProperty('--pin-h', (window.innerHeight + distance) + 'px');
      }
      update();
    }
    function update() {
      ticking = false;
      var total = track.scrollWidth, visible = viewport.clientWidth, x;
      if (pinned) {
        var top = section.getBoundingClientRect().top;
        x = Math.min(distance, Math.max(0, -top));
        section.style.setProperty('--x', x.toFixed(1) + 'px');
      } else {
        x = viewport.scrollLeft;
      }
      // The purple glow runs over the section's whole time on screen, not just the
      // pinned part: 0 when its top meets the bottom of the viewport, 1 when its
      // bottom leaves the top. Purple holds to --glow-a, then fades to black by --glow-b.
      var r = section.getBoundingClientRect();
      var g = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + window.innerHeight)));
      section.style.setProperty('--glow-a', (50 * g).toFixed(2) + '%');
      section.style.setProperty('--glow-b', (5 + 95 * g).toFixed(2) + '%');
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

    measure();
    window.addEventListener('scroll', request, { passive: true });
    viewport.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  });
})();

// News: a story with no image gets one of the five icons, picked at random on each load.
(function () {
  var slots = document.querySelectorAll('[data-random-icon] img');
  if (!slots.length) return;
  var ICONS = ['icon-belief-ink', 'icon-handoffs', 'icon-jargon', 'icon-waiting', 'icon-rings'];
  var last = -1;
  slots.forEach(function (img) {
    var i; do { i = Math.floor(Math.random() * ICONS.length); } while (i === last);   // no two the same in a row
    last = i; img.src = 'img/' + ICONS[i] + '.svg';
  });
})();
