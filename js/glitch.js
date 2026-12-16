// WebGL glitch for the large display headings (Special, XXL, XL, L) and anything marked [data-glitch].
//
// Each time you scroll down onto the heading its text is drawn, line for line, into a
// canvas laid exactly over it. A fragment shader then reveals it left to right:
// each part of the text rises 30px into place while bands of it slide sideways,
// a soft wobble runs through it and red / blue copies fringe the edges. The
// distortion eases out to nothing and the real text takes over again.
//
// No libraries. If WebGL is unavailable, or the visitor prefers reduced motion,
// the heading is simply left as normal text.
(function () {
  // Every heading set in Display Special, XXL, XL or L gets it, plus anything marked by hand.
  var els = document.querySelectorAll('[data-glitch], :is(h1, h2, h3, h4, h5, h6):is(.display-special, .display-xxl, .display-xl, .display-l)');
  if (!els.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var DURATION = 1.7;   // seconds
  var RISE = 30;        // px each part of the text travels up
  var PAD_X = 140;      // canvas overhang so displaced text is not cut off
  var PAD_Y = 50;

  var VERT = 'attribute vec2 aPos; varying vec2 vUv;' +
    'void main(){ vUv = vec2(aPos.x * .5 + .5, .5 - aPos.y * .5); gl_Position = vec4(aPos, 0., 1.); }';

  var FRAG = [
    'precision highp float;',
    'uniform sampler2D uTex; uniform vec2 uRes; uniform float uTime; uniform float uDur; uniform float uDpr; uniform float uRise; uniform vec3 uInk;',
    'varying vec2 vUv;',
    'float hash(float n){ return fract(sin(n) * 43758.5453123); }',
    'float noise(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }',
    'void main(){',
    '  vec2 uv = vUv;',
    '  float t = clamp(uTime / uDur, 0., 1.);',
    // Left-to-right stagger: every x position runs the same move, a little later.
    '  float local = clamp(t * 1.75 - uv.x * .75, 0., 1.);',
    '  float ease = 1. - pow(1. - local, 5.);',          // quint out
    '  float g = 1. - ease;',                             // distortion left to play out
    // Bands that jump sideways. Two overlapping band sizes, re-seeded a few times
    // a second and blended between seeds so the jumps glide instead of snapping.
    '  float px = uv.y * uRes.y / uDpr;',
    '  float clock = uTime * 9.;',
    '  float s0 = floor(clock), s1 = s0 + 1., sf = smoothstep(.55, 1., fract(clock));',
    '  float bA = floor(px / 26.), bB = floor(px / 9.);',
    '  float jA = mix(hash(bA * 7.13 + s0 * 3.7), hash(bA * 7.13 + s1 * 3.7), sf) - .5;',
    '  float gateA = mix(step(.5, hash(bA * 1.7 + s0)), step(.5, hash(bA * 1.7 + s1)), sf);',
    '  float jB = mix(hash(bB * 3.31 + s0 * 5.1), hash(bB * 3.31 + s1 * 5.1), sf) - .5;',
    '  float gateB = mix(step(.8, hash(bB * 2.9 + s0)), step(.8, hash(bB * 2.9 + s1)), sf);',
    '  float jump = jA * gateA + jB * gateB * .6;',
    '  float wobble = noise(px * .035 + uTime * 5.) - .5;',
    '  float dx = (jump * 150. + wobble * 46.) * g * g * uDpr / uRes.x;',
    '  float dy = uRise * g * uDpr / uRes.y;',
    '  vec2 p = vec2(uv.x + dx, uv.y - dy);',
    // Colour split: wider where a band is jumping.
    '  float split = (5. + 34. * abs(jump) + 10. * abs(wobble)) * g * uDpr / uRes.x;',
    '  float a  = texture2D(uTex, p).a;',
    '  float aR = texture2D(uTex, p - vec2(split, 0.)).a;',
    '  float aB = texture2D(uTex, p + vec2(split * 1.15, 0.)).a;',
    '  vec3 red = vec3(1., .29, .11), blue = vec3(.13, .22, 1.);',
    '  vec3 ghost = (aR * red + aB * blue) / max(aR + aB, .0001);',
    '  float ghostA = max(aR, aB) * smoothstep(0., .04, g);',
    '  vec3 col = mix(ghost, uInk, a);',
    '  float alpha = max(a, ghostA) * smoothstep(0., .22, local);',
    '  gl_FragColor = vec4(col * alpha, alpha);',
    '}'
  ].join('\n');

  function fontOf(cs) { return cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; }

  // Read the heading's rendered text from the DOM as runs: one per line, and per
  // child element (so a ™ set in another font is drawn in that font). Each run
  // has its text, left edge, baseline and font.
  function readRuns(el, ctx) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node, runs = [], range = document.createRange();
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (parent.closest('.glitch__canvas')) continue;
      var cs = getComputedStyle(parent), text = node.nodeValue, current = null;
      var upper = cs.textTransform === 'uppercase';
      ctx.font = fontOf(cs);
      var ascent = ctx.measureText('M').fontBoundingBoxAscent;
      for (var i = 0; i < text.length; i++) {
        range.setStart(node, i); range.setEnd(node, i + 1);
        var r = range.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        if (/\s/.test(text[i]) && !current) continue;
        if (!current || Math.abs(r.top - current.top) > r.height * .5) {
          current = { top: r.top, left: r.left, start: i, end: i + 1, src: text, upper: upper, font: ctx.font, ascent: ascent, spacing: cs.letterSpacing };
          runs.push(current);
        } else {
          current.end = i + 1;
        }
      }
    }
    return runs.map(function (l) {
      var str = l.src.slice(l.start, l.end).replace(/\s+$/, '');
      return { text: l.upper ? str.toUpperCase() : str, left: l.left, baseline: l.top + l.ascent, font: l.font, spacing: l.spacing };
    });
  }

  function parseColor(str) {
    var m = str.match(/[\d.]+/g) || [21, 22, 26];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  }

  function play(el) {
    var rect = el.getBoundingClientRect();
    var cs = getComputedStyle(el);
    var ink = parseColor(el._glitchInk);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cssW = Math.ceil(rect.width + PAD_X * 2), cssH = Math.ceil(rect.height + PAD_Y * 2);
    var W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);

    // 1. Text → 2D canvas (the texture). Only alpha matters; the shader colours it.
    var src = document.createElement('canvas'); src.width = W; src.height = H;
    var ctx = src.getContext('2d');
    ctx.scale(dpr, dpr);
    if ('fontKerning' in ctx) ctx.fontKerning = 'normal';
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#000';
    readRuns(el, ctx).forEach(function (l) {
      ctx.font = l.font;
      if ('letterSpacing' in ctx) ctx.letterSpacing = l.spacing === 'normal' ? '0px' : l.spacing;
      ctx.fillText(l.text, l.left - rect.left + PAD_X, l.baseline - rect.top + PAD_Y);
    });

    // 2. WebGL canvas over the heading.
    var canvas = document.createElement('canvas');
    canvas.className = 'glitch__canvas'; canvas.setAttribute('aria-hidden', 'true');
    canvas.width = W; canvas.height = H;
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    canvas.style.left = -PAD_X + 'px'; canvas.style.top = -PAD_Y + 'px';
    var gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return false;

    function shader(type, source) {
      var sh = gl.createShader(type); gl.shaderSource(sh, source); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { if (window.console) console.warn('Glitch shader failed:', e.message); return false; }
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.viewport(0, 0, W, H);
    gl.uniform2f(gl.getUniformLocation(prog, 'uRes'), W, H);
    gl.uniform1f(gl.getUniformLocation(prog, 'uDur'), DURATION);
    gl.uniform1f(gl.getUniformLocation(prog, 'uDpr'), dpr);
    gl.uniform1f(gl.getUniformLocation(prog, 'uRise'), RISE);
    gl.uniform3f(gl.getUniformLocation(prog, 'uInk'), ink[0], ink[1], ink[2]);
    var uTime = gl.getUniformLocation(prog, 'uTime');

    el.appendChild(canvas);
    var start = 0, run = el._glitchRun || 0;
    function release() { var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    // For checking a single frame: el.dataset.glitchFreeze = seconds.
    function frame(now) {
      if ((el._glitchRun || 0) !== run) { release(); return; }   // heading was reset mid-run
      if (!start) start = now;
      var frozen = el.dataset.glitchFreeze;
      var time = frozen != null ? parseFloat(frozen) : (now - start) / 1000;
      gl.uniform1f(uTime, Math.min(time, DURATION));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (frozen != null || time < DURATION) { requestAnimationFrame(frame); return; }
      // Hand back to the real text.
      el.classList.add('is-done'); el.classList.remove('is-ready');
      setTimeout(function () { canvas.remove(); release(); }, 260);
    }
    requestAnimationFrame(frame);
    return true;
  }

  function init() {
    var lastY = window.scrollY, goingDown = true;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y !== lastY) { goingDown = y > lastY; lastY = y; }
    }, { passive: true });

    function show(el) { el.classList.remove('is-ready'); el.classList.remove('is-done'); }

    els.forEach(function (el) {
      el._glitchInk = getComputedStyle(el).color;     // read before the text is hidden
      el.classList.add('glitch');
      // Already scrolled past on load: leave it visible.
      if (el.getBoundingClientRect().bottom < 0) el._glitchState = 'shown';
      else { el._glitchState = 'hidden'; el.classList.add('is-ready'); }
    });

    // Scrolling down onto a heading plays it, every time. Scrolling up onto it
    // never does: it is simply there. A heading only re-arms once it has dropped
    // back off the bottom of the screen (you have scrolled up above it).
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        if (entry.intersectionRatio >= 0.6) {
          if (el._glitchState === 'shown') return;
          el._glitchState = 'shown';
          var ok = false;
          if (goingDown) { try { ok = play(el); } catch (e) { if (window.console) console.warn('Glitch failed:', e); } }
          if (!ok) show(el);
        } else if (!entry.isIntersecting && el._glitchState === 'shown' && entry.boundingClientRect.top > 0) {
          el._glitchState = 'hidden';
          el._glitchRun = (el._glitchRun || 0) + 1;      // cancels a run still in progress
          var old = el.querySelector('.glitch__canvas'); if (old) old.remove();
          el.classList.remove('is-done'); el.classList.add('is-ready');
        }
      });
    }, { threshold: [0, 0.6] });
    els.forEach(function (el) { io.observe(el); });
  }

  // The text must be measured in its real font.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init); else window.addEventListener('load', init);
})();
