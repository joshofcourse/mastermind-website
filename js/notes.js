// Review notes — a design-feedback tool, not part of the site.
// Alt + click anywhere to pin a note to that spot. Notes are kept in this
// browser (localStorage) and, when tools/notes-server.py is running, every
// change is also written to feedback.json in the project folder so the notes
// can be read and applied from there. Notes are merged, never overwritten: one
// only disappears here when you delete it or after it has been applied.
// "Save file" and "Copy" still export the notes by hand.
// To remove the tool, delete this file and its <script> tag on each page.
(function () {
  // Only for local review: opened from disk or from a local server. On a
  // published page the tool stays off.
  var host = location.hostname;
  if (location.protocol !== 'file:' && host !== 'localhost' && host !== '127.0.0.1') return;

  var KEY = 'mastermind-notes';
  var PAGE = (location.pathname.split('/').pop() || 'index.html');
  var notes = load();
  var layer, panel, toggle, composer, raf = 0;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch (e) {} }
  function save() { store(); render(); push(); }
  function pageNotes() { return notes.filter(function (n) { return n.page === PAGE; }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---- Sync with feedback.json through the local notes saver -----------------
  // The browser copy is never thrown away on load. Notes are merged by id with
  // the file; a note only leaves this browser when you delete it here, or when
  // it has been applied and the saver lists its id as applied.
  var SERVER = 'http://127.0.0.1:4333/notes';
  var GONE = KEY + '-deleted';
  function gone() { try { return JSON.parse(localStorage.getItem(GONE)) || []; } catch (e) { return []; } }
  function markGone(ids) { try { localStorage.setItem(GONE, JSON.stringify(gone().concat(ids).slice(-500))); } catch (e) {} }
  function setOnline(v) { if (typeof status !== 'undefined' && status) status.textContent = v ? 'Saved to feedback.json in the project (' + notes.length + ').' : 'Notes saver is not running. Your notes are safe in this browser and will sync when it is back.'; }
  function merge(data) {
    var applied = (data && data.applied) || [], remote = (data && data.notes) || [], deleted = gone();
    var have = {}, changed = false;
    notes = notes.filter(function (n) { var keep = applied.indexOf(n.id) < 0; if (!keep) changed = true; return keep; });
    notes.forEach(function (n) { have[n.id] = 1; });
    remote.forEach(function (n) { if (!have[n.id] && deleted.indexOf(n.id) < 0 && applied.indexOf(n.id) < 0) { notes.push(n); changed = true; } });
    if (changed) { store(); render(); }
  }
  function push() {
    if (!window.fetch) return;
    // text/plain keeps this a simple request, so no preflight is needed from a local file.
    fetch(SERVER, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ notes: notes, deleted: gone() }) })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (data) { merge(data); setOnline(true); })
      .catch(function () { setOnline(false); });
  }
  function pull() { push(); }   // every load sends what this browser has, then merges the reply

  // ---- A stable-enough CSS path to the clicked element ---------------------
  function selectorFor(node) {
    var parts = [];
    while (node && node.nodeType === 1 && node !== document.body && parts.length < 6) {
      if (node.id) { parts.unshift('#' + node.id); break; }
      var part = node.tagName.toLowerCase();
      var cls = (node.getAttribute('class') || '').split(/\s+/).filter(function (c) { return c && !/^is-|^mm-notes/.test(c); })[0];
      if (cls) part += '.' + cls;
      var parent = node.parentElement;
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (c) { return c.tagName === node.tagName; });
        if (same.length > 1) part += ':nth-of-type(' + (same.indexOf(node) + 1) + ')';
      }
      parts.unshift(part);
      node = parent;
    }
    return parts.join(' > ');
  }
  function find(sel) { try { return sel ? document.querySelector(sel) : null; } catch (e) { return null; } }

  // ---- Styles (scoped with the mm-notes prefix) -----------------------------
  var css = [
    '.mm-notes-layer{position:absolute;top:0;left:0;width:0;height:0;z-index:2147483000;}',
    '.mm-notes-pin{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50% 50% 50% 2px;background:#ff5a1f;color:#fff;font:600 12px/26px "Staff",Arial,sans-serif;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35);border:0;padding:0;}',
    '.mm-notes-pin:hover,.mm-notes-pin.is-active{background:#15161a;}',
    '.mm-notes-box{position:absolute;z-index:2147483001;width:280px;background:#15161a;color:#fff;padding:14px;font:400 14px/1.35 "Staff",Arial,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4);}',
    '.mm-notes-box textarea{display:block;width:100%;min-height:84px;resize:vertical;background:#fff;color:#15161a;border:0;border-radius:4px;padding:8px 10px;font:inherit;}',
    '.mm-notes-box small{display:block;margin:0 0 8px;opacity:.6;font-size:11px;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.mm-notes-row{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;}',
    '.mm-notes-btn{border:1px solid #fff;background:transparent;color:#fff;border-radius:4px;padding:6px 10px;font:600 12px/1 "Staff",Arial,sans-serif;text-transform:uppercase;cursor:pointer;}',
    '.mm-notes-btn--solid{background:#ff5a1f;border-color:#ff5a1f;}',
    '.mm-notes-btn:hover{opacity:.8;}',
    '.mm-notes-toggle{position:fixed;right:16px;bottom:16px;z-index:2147483002;background:#ff5a1f;color:#fff;border:0;border-radius:100px;padding:10px 16px;font:600 13px/1 "Staff",Arial,sans-serif;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35);}',
    '.mm-notes-panel{position:fixed;right:16px;bottom:60px;z-index:2147483002;width:340px;max-height:min(70vh,560px);display:none;flex-direction:column;background:#15161a;color:#fff;font:400 14px/1.35 "Staff",Arial,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45);}',
    '.mm-notes-panel.is-open{display:flex;}',
    '.mm-notes-panel header{padding:14px 16px 10px;font:600 12px/1.3 "Staff",Arial,sans-serif;text-transform:uppercase;opacity:.7;}',
    '.mm-notes-list{overflow:auto;padding:0 16px;flex:1;}',
    '.mm-notes-item{display:flex;gap:10px;padding:12px 0;border-top:1px solid rgba(255,255,255,.18);cursor:pointer;}',
    '.mm-notes-item b{flex:none;width:22px;height:22px;border-radius:50%;background:#ff5a1f;font:600 11px/22px "Staff",Arial,sans-serif;text-align:center;}',
    '.mm-notes-item p{margin:0;flex:1;white-space:pre-wrap;word-break:break-word;}',
    '.mm-notes-item em{display:block;font-style:normal;font-size:11px;opacity:.55;margin-top:4px;}',
    '.mm-notes-item button{flex:none;align-self:flex-start;background:none;border:0;color:#fff;opacity:.5;cursor:pointer;font-size:16px;line-height:1;padding:2px;}',
    '.mm-notes-item button:hover{opacity:1;}',
    '.mm-notes-empty{padding:4px 0 16px;opacity:.7;}',
    '.mm-notes-panel footer{display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px 14px;border-top:1px solid rgba(255,255,255,.18);}',
    '.mm-notes-status{flex-basis:100%;font-size:11px;opacity:.7;min-height:14px;}',
    'body.mm-notes-alt, body.mm-notes-alt *{cursor:crosshair !important;}'
  ].join('');
  var style = el('style'); style.textContent = css; document.head.appendChild(style);

  // ---- UI -------------------------------------------------------------------
  layer = el('div', 'mm-notes-layer'); document.body.appendChild(layer);
  toggle = el('button', 'mm-notes-toggle'); toggle.type = 'button'; document.body.appendChild(toggle);
  panel = el('div', 'mm-notes-panel');
  var head = el('header', null, 'Notes · Alt + click to add');
  var list = el('div', 'mm-notes-list');
  var foot = el('footer');
  var bSave = el('button', 'mm-notes-btn mm-notes-btn--solid', 'Save file');
  var bCopy = el('button', 'mm-notes-btn', 'Copy');
  var bClear = el('button', 'mm-notes-btn', 'Clear all');
  var status = el('div', 'mm-notes-status');
  [bSave, bCopy, bClear].forEach(function (b) { b.type = 'button'; foot.appendChild(b); });
  foot.appendChild(status);
  panel.appendChild(head); panel.appendChild(list); panel.appendChild(foot);
  document.body.appendChild(panel);

  toggle.addEventListener('click', function () { panel.classList.toggle('is-open'); });

  function exportJson() {
    return JSON.stringify(notes.map(function (n, i) {
      return { number: i + 1, page: n.page, note: n.note, element: n.selector, elementText: n.text, viewport: n.viewport, created: n.created };
    }), null, 2);
  }
  bSave.addEventListener('click', function () {
    var a = el('a'); a.href = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    a.download = 'mastermind-notes.json'; document.body.appendChild(a); a.click(); a.remove();
    status.textContent = 'Saved mastermind-notes.json to your Downloads folder.';
  });
  bCopy.addEventListener('click', function () {
    var text = exportJson();
    function done() { status.textContent = 'Copied ' + notes.length + ' note(s) as JSON.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var t = el('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
  });
  bClear.addEventListener('click', function () {
    if (!notes.length || !window.confirm('Delete all ' + notes.length + ' notes on every page?')) return;
    markGone(notes.map(function (n) { return n.id; })); notes = []; save(); status.textContent = 'All notes cleared.';
  });

  function closeComposer() { if (composer) { composer.remove(); composer = null; } }

  function openComposer(docX, docY, existing, anchor) {
    closeComposer();
    composer = el('div', 'mm-notes-box');
    var label = el('small', null, existing ? 'Edit note' : 'New note · ' + PAGE);
    var ta = el('textarea'); ta.placeholder = 'What should change here?'; ta.value = existing ? existing.note : '';
    var row = el('div', 'mm-notes-row');
    var cancel = el('button', 'mm-notes-btn', 'Cancel'); cancel.type = 'button';
    var ok = el('button', 'mm-notes-btn mm-notes-btn--solid', 'Save'); ok.type = 'button';
    row.appendChild(cancel); row.appendChild(ok);
    composer.appendChild(label); composer.appendChild(ta); composer.appendChild(row);
    var left = Math.min(docX + 16, window.scrollX + document.documentElement.clientWidth - 296);
    composer.style.left = Math.max(8, left) + 'px'; composer.style.top = (docY + 16) + 'px';
    document.body.appendChild(composer);
    ta.focus();

    function commit() {
      var text = ta.value.trim();
      if (!text) { closeComposer(); return; }
      if (existing) { existing.note = text; }
      else { anchor.note = text; notes.push(anchor); }
      closeComposer(); save();
    }
    ok.addEventListener('click', commit);
    cancel.addEventListener('click', closeComposer);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeComposer();
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit();
    });
  }

  // ---- Alt + click ------------------------------------------------------------
  function isOurs(t) { return t && t.closest && t.closest('.mm-notes-layer,.mm-notes-box,.mm-notes-panel,.mm-notes-toggle'); }
  document.addEventListener('click', function (e) {
    if (!e.altKey || isOurs(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    var target = e.target, rect = target.getBoundingClientRect();
    var anchor = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      page: PAGE,
      selector: selectorFor(target),
      text: (target.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
      rx: rect.width ? (e.clientX - rect.left) / rect.width : 0,
      ry: rect.height ? (e.clientY - rect.top) / rect.height : 0,
      docX: e.pageX, docY: e.pageY,
      viewport: window.innerWidth + '×' + window.innerHeight,
      created: new Date().toISOString()
    };
    openComposer(e.pageX, e.pageY, null, anchor);
  }, true);
  // Stop Alt + mousedown from starting text selection / link drags.
  document.addEventListener('mousedown', function (e) { if (e.altKey && !isOurs(e.target)) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Alt') document.body.classList.add('mm-notes-alt'); if (e.key === 'Escape') closeComposer(); });
  document.addEventListener('keyup', function (e) { if (e.key === 'Alt') document.body.classList.remove('mm-notes-alt'); });
  window.addEventListener('blur', function () { document.body.classList.remove('mm-notes-alt'); });

  // ---- Render -------------------------------------------------------------------
  function position() {
    raf = 0;
    Array.prototype.forEach.call(layer.children, function (pin) {
      var n = pin._note, target = find(n.selector), x = n.docX, y = n.docY;
      if (target) { var r = target.getBoundingClientRect(); x = r.left + window.scrollX + r.width * n.rx; y = r.top + window.scrollY + r.height * n.ry; }
      pin.style.left = x + 'px'; pin.style.top = y + 'px';
    });
  }
  function requestPosition() { if (!raf) raf = requestAnimationFrame(position); }

  function render() {
    var here = pageNotes();
    toggle.textContent = 'Notes' + (notes.length ? ' (' + notes.length + ')' : '');
    layer.textContent = ''; list.textContent = '';
    if (!notes.length) list.appendChild(el('div', 'mm-notes-empty', 'No notes yet. Hold Alt (Option) and click anything on the page.'));
    notes.forEach(function (n, i) {
      var num = i + 1, onPage = n.page === PAGE, pin;
      if (onPage) {
        pin = el('button', 'mm-notes-pin', String(num)); pin.type = 'button'; pin.title = n.note; pin._note = n;
        pin.addEventListener('click', function (e) { if (e.altKey) return; openComposer(parseFloat(pin.style.left), parseFloat(pin.style.top), n); });
        layer.appendChild(pin);
      }
      var item = el('div', 'mm-notes-item');
      var body = el('p', null, n.note); body.appendChild(el('em', null, n.page + (n.text ? ' · “' + n.text.slice(0, 40) + '”' : '')));
      var del = el('button', null, '×'); del.type = 'button'; del.title = 'Delete note';
      item.appendChild(el('b', null, String(num))); item.appendChild(body); item.appendChild(del);
      del.addEventListener('click', function (e) { e.stopPropagation(); markGone([n.id]); notes = notes.filter(function (x) { return x !== n; }); save(); });
      item.addEventListener('click', function () {
        if (!onPage) { location.href = n.page; return; }
        var y = parseFloat(pin.style.top) || n.docY;
        window.scrollTo({ top: Math.max(0, y - window.innerHeight / 2), behavior: 'smooth' });
        pin.classList.add('is-active'); setTimeout(function () { pin.classList.remove('is-active'); }, 1600);
      });
      list.appendChild(item);
    });
    position();
    void here;
  }

  render();
  pull();
  window.addEventListener('resize', requestPosition);
  window.addEventListener('scroll', requestPosition, { passive: true });
  window.addEventListener('load', requestPosition);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { notes = load(); render(); } });
})();
