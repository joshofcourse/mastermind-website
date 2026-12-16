// Film-grain noise over the whole site.
//
// A click-through layer above the page, filled with a small tile of random
// pixels. The grain is attached to the page: it scrolls with the content.
// The look is set by NOISE below.
(function () {
  var NOISE = {
    amount: 10,           // % opacity of the grain layer
    size: 0.5,            // grain scale: 1 = one noise pixel per screen pixel
    contrast: 100,        // % how far pixels stray from mid grey
    blur: 0.3,            // px of blur on the grain, to soften it
    blend: 'difference',  // overlay | soft-light | multiply | screen | difference | normal
    colour: false,        // true = coloured grain, false = grey
    animate: false,       // flicker like film
    fps: 1                // flicker speed
  };
  var TILE = 220;
  var KEY = 'mastermind-noise';
  var cfg = Object.assign({}, NOISE);
  // The Pages menu has a Noise panel for trying other values; those are kept in
  // this browser and override NOISE until its Reset is pressed.
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}

  var layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:-' + TILE + 'px;z-index:2147482000;pointer-events:none;background-repeat:repeat;will-change:transform;';
  document.body.appendChild(layer);

  var canvas = document.createElement('canvas'); canvas.width = canvas.height = TILE;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timer = 0;

  function paintTile() {
    var img = ctx.createImageData(TILE, TILE), d = img.data, spread = cfg.contrast / 100 * 255;
    for (var i = 0; i < d.length; i += 4) {
      var g = 127.5 + (Math.random() - 0.5) * spread;
      if (cfg.colour) { d[i] = 127.5 + (Math.random() - 0.5) * spread; d[i + 1] = 127.5 + (Math.random() - 0.5) * spread; d[i + 2] = 127.5 + (Math.random() - 0.5) * spread; }
      else { d[i] = d[i + 1] = d[i + 2] = g; }
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    layer.style.backgroundImage = 'url(' + canvas.toDataURL('image/png') + ')';
  }
  function apply(repaint) {
    if (repaint) paintTile();
    layer.style.opacity = cfg.amount / 100;
    layer.style.mixBlendMode = cfg.blend;
    layer.style.backgroundSize = (TILE * cfg.size) + 'px ' + (TILE * cfg.size) + 'px';
    layer.style.imageRendering = cfg.size > 1 ? 'pixelated' : 'auto';
    layer.style.filter = cfg.blur > 0 ? 'blur(' + cfg.blur + 'px)' : '';
    layer.style.display = cfg.amount > 0 ? '' : 'none';
    clearInterval(timer); layer.style.transform = '';
    if (cfg.animate && !reduce && cfg.amount > 0) {
      timer = setInterval(function () {
        if (document.hidden) return;
        layer.style.transform = 'translate(' + Math.round((Math.random() - 0.5) * TILE) + 'px,' + Math.round((Math.random() - 0.5) * TILE) + 'px)';
      }, 1000 / Math.max(1, cfg.fps));
    }
  }
  apply(true);

  // Move the grain with the page instead of leaving it pinned to the screen.
  var ticking = false;
  function follow() { ticking = false; layer.style.backgroundPosition = (-window.scrollX) + 'px ' + (-window.scrollY) + 'px'; }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(follow); } }, { passive: true });
  follow();

  // Used by the Noise panel in js/pages.js.
  window.MastermindNoise = {
    get: function () { return Object.assign({}, cfg); },
    defaults: function () { return Object.assign({}, NOISE); },
    set: function (key, value) { cfg[key] = value; apply(key === 'contrast' || key === 'colour'); try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} },
    reset: function () { cfg = Object.assign({}, NOISE); try { localStorage.removeItem(KEY); } catch (e) {} apply(true); }
  };
})();
