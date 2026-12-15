// Mastermind — Website Phase 1. Plain JS, no dependencies.

// Nav: collapse to the small pill once the page has scrolled; CSS handles the
// animation and the hover-to-open.
(function () {
  var nav = document.querySelector('[data-nav]');
  if (!nav) return;
  // Collapse once half a viewport height has been scrolled.
  function update() { nav.classList.toggle('is-collapsed', window.scrollY > window.innerHeight * 0.5); }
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
// with overflow hidden, and a fixed gap stays between bands until one is gone.
(function () {
  var wrap = document.querySelector('[data-footer]');
  if (!wrap) return;
  var footer = wrap.querySelector('.footer');
  var stack = wrap.querySelector('.wm-stack');
  if (!footer || !stack) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var RATIO = 18.7256 / 282.349;   // wordmark height / width
  var GAP = 0.1;                   // line between bands, as a share of logo height
  var STAGGER = 0.55;              // how much later the lowest band starts closing
  var layers = Array.prototype.slice.call(stack.querySelectorAll('.wm-stack__layer'));
  var upper = layers.slice(0, -1); // every band except the final, full logo
  var fractions = upper.map(function (el) { return parseFloat(el.style.getPropertyValue('--f')); });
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
      var gap = Math.min(GAP * h, bandH);          // full line until the band is nearly gone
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
      if (bar) {
        // Fixed-length bar (the share of the row on screen) that slides, not grows.
        var trackW = bar.parentNode.clientWidth;
        var barW = trackW * Math.min(1, visible / total);
        var progress = distance > 0 ? Math.min(1, x / distance) : 0;
        bar.style.setProperty('--bar-w', barW.toFixed(1) + 'px');
        bar.style.setProperty('--bar-x', ((trackW - barW) * progress).toFixed(1) + 'px');
      }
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
