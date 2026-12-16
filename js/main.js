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

// Stacking cards ([data-stack]). The stacking itself is CSS (sticky cards inside clipping
// boxes, see .fd-stories in styles.css), so it tracks the scroll exactly. This only measures
// the cards, eases the scale of a card as the next one slides over it and glitches its contents
// in step with the scroll, and hides the heading ([data-stack-head]) once the first card is covering it.
(function () {
  var lists = document.querySelectorAll('[data-stack]');
  if (!lists.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 901px)');

  // One shared SVG filter for the glitch, built to look like the heading glitch (js/glitch.js):
  // wide and narrow bands of the whole card jump sideways, a soft wobble runs through it, and
  // red and blue ghost copies fringe both the card's edges and its text, with the real colours on top.
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  var FLAT = '<feFuncG type="linear" slope="0" intercept="0.5"/><feFuncA type="linear" slope="0" intercept="1"/>';   // no vertical movement, solid map
  svg.innerHTML =
    '<filter id="stack-glitch" x="-20%" y="0" width="140%" height="100%" color-interpolation-filters="sRGB">' +
      // Noise that only varies down the page = horizontal bands. Wide bands: about half of them jump.
      '<feTurbulence type="fractalNoise" baseFrequency="0.0001 0.03" numOctaves="1" seed="1" result="nWide"/>' +
      '<feComponentTransfer in="nWide" result="wide"><feFuncR type="discrete" tableValues="0.5 0.5 0.9 0.1 0.5 0.75 0.3 0.6 0.5 0.5"/>' + FLAT + '</feComponentTransfer>' +
      // Narrow bands: fewer jump, and not as far.
      '<feTurbulence type="fractalNoise" baseFrequency="0.0001 0.11" numOctaves="1" seed="2" result="nThin"/>' +
      '<feComponentTransfer in="nThin" result="thin"><feFuncR type="discrete" tableValues="0.5 0.5 0.5 0.26 0.5 0.5 0.74 0.5 0.5 0.5"/>' + FLAT + '</feComponentTransfer>' +
      '<feComposite in="wide" in2="thin" operator="arithmetic" k1="0" k2="1" k3="1" k4="-0.5" result="bands"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="bands" scale="0" xChannelSelector="R" yChannelSelector="G" result="jumped"/>' +
      // The soft wobble.
      '<feTurbulence type="fractalNoise" baseFrequency="0.0001 0.012" numOctaves="1" seed="3" result="nSoft"/>' +
      '<feComponentTransfer in="nSoft" result="soft">' + FLAT + '</feComponentTransfer>' +
      '<feDisplacementMap in="jumped" in2="soft" scale="0" xChannelSelector="R" yChannelSelector="G" result="moved"/>' +
      // Red and blue ghosts (the heading glitch's colours) of the card itself, pushed out either side.
      '<feColorMatrix in="moved" type="matrix" values="0 0 0 0 1  0 0 0 0 0.29  0 0 0 0 0.11  0 0 0 1 0" result="red"/>' +
      '<feOffset in="red" dx="0" result="redShift"/>' +
      '<feColorMatrix in="moved" type="matrix" values="0 0 0 0 0.13  0 0 0 0 0.22  0 0 0 0 1  0 0 0 1 0" result="blue"/>' +
      '<feOffset in="blue" dx="0" result="blueShift"/>' +
      // The same ghosts for what is light on the card (text, logo, photo): its brightness becomes a mask.
      '<feColorMatrix in="moved" type="luminanceToAlpha" result="lum"/>' +
      '<feComponentTransfer in="lum" result="light"><feFuncA type="linear" slope="1.5" intercept="-0.2"/></feComponentTransfer>' +
      '<feColorMatrix in="light" type="matrix" values="0 0 0 0 1  0 0 0 0 0.29  0 0 0 0 0.11  0 0 0 1 0" result="redInk"/>' +
      '<feOffset in="redInk" dx="0" result="redInkShift"/>' +
      '<feColorMatrix in="light" type="matrix" values="0 0 0 0 0.13  0 0 0 0 0.22  0 0 0 0 1  0 0 0 1 0" result="blueInk"/>' +
      '<feOffset in="blueInk" dx="0" result="blueInkShift"/>' +
      '<feComposite in="moved" in2="light" operator="in" result="lightTop"/>' +
      '<feMerge><feMergeNode in="redShift"/><feMergeNode in="blueShift"/><feMergeNode in="moved"/>' +
        '<feMergeNode in="redInkShift"/><feMergeNode in="blueInkShift"/><feMergeNode in="lightTop"/></feMerge>' +
    '</filter>';
  document.body.appendChild(svg);
  var fNoise = svg.querySelectorAll('feTurbulence'), fMove = svg.querySelectorAll('feDisplacementMap');
  var fShift = svg.querySelectorAll('feOffset');

  // The glitch runs on scroll energy: every pixel scrolled adds to it, and it drains away
  // over about a third of a second once scrolling stops. Fast scrolling = extreme, stopped = clean.
  var energy = 0, lastY = window.scrollY, running = false, frameNo = 0;
  function glitchFrame() {
    energy *= 0.86;
    if (energy < 0.01) energy = 0;
    frameNo++;
    if (frameNo % 6 === 0) {                                   // new bands about ten times a second, like the heading
      fNoise[0].setAttribute('seed', 1 + Math.floor(Math.random() * 97));
      fNoise[1].setAttribute('seed', 1 + Math.floor(Math.random() * 97));
    }
    fNoise[2].setAttribute('seed', 1 + Math.floor(frameNo / 3) % 97);
    fMove[0].setAttribute('scale', (420 * energy).toFixed(1));  // bands jump up to about 170px either way
    fMove[1].setAttribute('scale', (110 * energy).toFixed(1));  // wobble
    var split = (4 + 24 * energy) * Math.min(1, energy * 8);
    fShift[0].setAttribute('dx', (-split).toFixed(2)); fShift[1].setAttribute('dx', (split * 1.15).toFixed(2));   // card edges
    fShift[2].setAttribute('dx', (-split).toFixed(2)); fShift[3].setAttribute('dx', (split * 1.15).toFixed(2));   // text
    if (energy > 0) requestAnimationFrame(glitchFrame);
    else { running = false; document.dispatchEvent(new Event('stack-settle')); }
  }
  if (!reduce) window.addEventListener('scroll', function () {
    var y = window.scrollY;
    energy = Math.min(1, energy + Math.abs(y - lastY) / 90);
    lastY = y;
    if (!running) { running = true; requestAnimationFrame(glitchFrame); }
  }, { passive: true });
  lists.forEach(function (list) {
    var items = Array.prototype.slice.call(list.children);
    var cards = items.map(function (item) { return item.querySelector('.story__card'); });
    var head = list.parentNode.querySelector('[data-stack-head]');
    var stick = 0, slot = 0, gap = 0, stacked = false, ticking = false;

    function measure() {
      var vh = window.innerHeight;
      // Natural card heights first, with the stacking switched off.
      list.classList.remove('is-stacked');
      list.style.removeProperty('--slot'); list.style.removeProperty('--tail');
      stacked = wide.matches;
      if (stacked) {
        slot = 0;
        cards.forEach(function (card) { slot = Math.max(slot, card.offsetHeight); });
        gap = parseFloat(getComputedStyle(list).rowGap) || 0;
        // Centre the cards; a card taller than the space under the nav sits just below the nav instead.
        stick = Math.max(96, Math.round((vh - slot) / 2));
        list.style.setProperty('--slot', slot + 'px');
        list.style.setProperty('--stick', stick + 'px');
        // Room under the list, so the section's end meets the bottom of the viewport just as
        // the last card reaches the middle. Until then the heading stays pinned.
        list.style.setProperty('--tail', Math.max(0, vh - stick - slot) + 'px');
        list.classList.add('is-stacked');
      }
      update();
    }
    function update() {
      ticking = false;
      items.forEach(function (item, i) {
        var next = items[i + 1], p = 0, nextIn = false;
        if (stacked && next && !reduce) {
          var nextTop = next.getBoundingClientRect().top;
          // 0 when this card has just stuck and the next one starts to slide over it, 1 once the next has stuck too.
          p = 1 - (nextTop - stick) / (slot + gap);
          p = Math.min(1, Math.max(0, p));
          nextIn = nextTop + slot <= window.innerHeight;       // the next card's bottom edge has come into view
        }
        item.style.setProperty('--s', (1 - 0.1 * p).toFixed(4));
        // A card can glitch from the moment the bottom of the next card reaches the bottom of the
        // viewport until that card has fully covered it, and only while there is scroll energy.
        item.classList.toggle('is-glitching', nextIn && p < 1 && energy > 0.01);
      });
      // The heading goes once the first card is stuck in front of it, and comes back on the way up.
      if (head) head.classList.toggle('is-covered', stacked && items[0].getBoundingClientRect().top <= stick + 1);
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

    measure();
    window.addEventListener('scroll', request, { passive: true });
    document.addEventListener('stack-settle', update);      // drop the filter once the glitch has died away
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  });
})();
