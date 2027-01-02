/* =========================================================================
   IRON SAGA MYTHS — mobile UI layer (egypt0102). Classic script, file:// safe, no ES modules.
     • Eye button (top bar, every size): hides every overlay so the art plays clean; tap anywhere / eye / Escape brings it back.
       State is kept in sessionStorage. Disabled on the gate, during openings, on the finale and while the Grimoire is open.
     • Rune button + lore bottom sheet (<= 767px): lore no longer floats over the art.
     • Strip measurements: the gradient height, the rune / depth-readout anchors (CSS vars), and window.ISM_MOBILE for QA.
   No auto-hide on scroll. No backdrop-filter.
   ========================================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mq = window.matchMedia ? window.matchMedia('(max-width: 767px)') : { matches: false };
  var KEY = 'ism-ui-hidden';
  var body = document.body, root = document.documentElement;
  var stage = null, T = null;
  var pref = false;            // the visitor's choice (kept in sessionStorage)
  var ctx = { ok: false };     // where we are
  var eyeBtn = null, pill = null, rune = null, sheet = null, ro = null;
  var sheetKey = '', lastFocus = null;
  var hiddenSince = 0;

  try { pref = window.sessionStorage.getItem(KEY) === '1'; } catch (e) {}
  function savePref() { try { window.sessionStorage.setItem(KEY, pref ? '1' : '0'); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var EYE_ON = '<svg class="ism-eye__on" viewBox="0 0 24 24" aria-hidden="true"><path d="M1.8 12S5.6 5.4 12 5.4 22.2 12 22.2 12 18.4 18.6 12 18.6 1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3.1"/></svg>';
  var EYE_OFF = '<svg class="ism-eye__off" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 9.2C5 7 8 5.4 12 5.4c6.4 0 10.2 6.6 10.2 6.6s-1 1.7-2.8 3.4M14.6 18.3c-.9.2-1.7.3-2.6.3C5.6 18.6 1.8 12 1.8 12s1-1.7 2.7-3.3"/><path d="M9.9 9.9a3.1 3.1 0 0 0 4.2 4.2"/><path d="M3.5 3.5l17 17"/></svg>';
  var RUNE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3v18M8.5 6.5l7.5 4.2-7.5 4.2M8.5 12l5 3 3.5 6"/></svg>';

  /* ------------------------------------------------------------ context */
  function openingActive() { try { return !!(window.ISM_OPENINGS && ISM_OPENINGS.state && ISM_OPENINGS.state().active); } catch (e) { return false; } }
  function grimOpen() { return body.classList.contains('ism-grim-open') || !!(window.ISMGrimoire && ISMGrimoire.isOpen && ISMGrimoire.isOpen()); }
  function modalOpen() { var m = $('#modal'), f = $('#forge'); return !!((m && !m.hidden) || (f && !f.hidden)); }
  function readContext() {
    var gate = !stage || stage.classList.contains('at-gate') || body.classList.contains('gate-locked') || (T && T.gate && (T.gate.locked || T.gate.entering));
    var fin = !!stage && stage.classList.contains('in-finale');
    var ready = body.classList.contains('is-ready') && !body.classList.contains('ism-loading');
    var op = openingActive();
    return { gate: !!gate, fin: fin, op: op, grim: grimOpen(), modal: modalOpen(), ready: ready,
      ok: !!ready && !gate && !fin && !op && !grimOpen() };
  }

  /* ------------------------------------------------------------ eye */
  function setHidden(v, remember) {
    if (remember !== false) { pref = !!v; savePref(); }
    hiddenSince = performance.now();
    apply();
  }
  function apply() {
    ctx = readContext();
    var hide = pref && ctx.ok;
    body.classList.toggle('ism-ui-hidden', hide);
    body.classList.toggle('ism-eye-na', !ctx.ok);
    body.classList.toggle('m-fin', ctx.fin);
    if (eyeBtn) {
      eyeBtn.setAttribute('aria-pressed', hide ? 'true' : 'false');
      eyeBtn.setAttribute('aria-label', hide ? 'Show the interface' : 'Hide the interface — watch the art');
      eyeBtn.title = hide ? 'Show the interface' : 'Hide the interface';
      if (!ctx.ok) eyeBtn.setAttribute('aria-disabled', 'true'); else eyeBtn.removeAttribute('aria-disabled');
    }
    if (hide && sheet && sheet.classList.contains('is-open')) closeSheet(true);
    syncRune();
  }
  function buildEye() {
    if (eyeBtn || !document.body) return true;
    var settings = $('.ism-nav__right .ism-settings');
    if (!settings) return false;
    eyeBtn = document.createElement('button');
    eyeBtn.type = 'button'; eyeBtn.className = 'ism-eye'; eyeBtn.setAttribute('aria-pressed', 'false');
    eyeBtn.setAttribute('aria-label', 'Hide the interface — watch the art');
    eyeBtn.innerHTML = EYE_ON + EYE_OFF;
    settings.parentNode.insertBefore(eyeBtn, settings);
    eyeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!ctx.ok) return;
      setHidden(!body.classList.contains('ism-ui-hidden'));
    });
    return true;
  }
  function buildPill() {
    pill = document.createElement('button');
    pill.type = 'button'; pill.className = 'ism-eye-pill'; pill.setAttribute('aria-label', 'Show the interface');
    pill.innerHTML = EYE_OFF.replace('ism-eye__off', '');
    pill.addEventListener('click', function (e) { e.stopPropagation(); setHidden(false); });
    body.appendChild(pill);
  }
  // one tap / click anywhere brings everything back (a swipe to scroll does not)
  var tapDown = null;
  document.addEventListener('pointerdown', function (e) {
    if (!body.classList.contains('ism-ui-hidden')) { tapDown = null; return; }
    tapDown = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (!tapDown || !body.classList.contains('ism-ui-hidden')) { tapDown = null; return; }
    var d = Math.abs(e.clientX - tapDown.x) + Math.abs(e.clientY - tapDown.y), dt = performance.now() - tapDown.t;
    tapDown = null;
    if (d < 12 && dt < 500 && performance.now() - hiddenSince > 250) setHidden(false);
  }, true);
  document.addEventListener('pointercancel', function () { tapDown = null; }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (sheet && sheet.classList.contains('is-open')) { e.preventDefault(); e.stopPropagation(); closeSheet(); return; }
    if (body.classList.contains('ism-ui-hidden')) { e.preventDefault(); setHidden(false); }
  }, true);

  /* ------------------------------------------------------------ rune + sheet */
  function loreFor(key) { var V = window.ISMV2; return V && V.LORE && V.LORE[key] || null; }
  function curKey() { try { return T && T.keys ? T.keys[T.chapter()] : ''; } catch (e) { return ''; } }
  function buildRune() {
    rune = document.createElement('button');
    rune.type = 'button'; rune.id = 'mRune'; rune.innerHTML = RUNE_SVG;
    rune.setAttribute('aria-haspopup', 'dialog'); rune.setAttribute('aria-label', 'Open the lore');
    rune.addEventListener('click', function (e) { e.stopPropagation(); openSheet(curKey()); });
    stage.appendChild(rune);
    ro = document.createElement('div'); ro.className = 'm-ro'; ro.setAttribute('aria-hidden', 'true'); ro.hidden = true;
    stage.appendChild(ro);
  }
  function buildSheet() {
    sheet = document.createElement('div');
    sheet.id = 'mSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-labelledby', 'mSheetHl');
    sheet.setAttribute('data-lenis-prevent', '');
    sheet.innerHTML = '<div class="m-sheet__scrim"></div>' +
      '<div class="m-sheet__panel" data-lenis-prevent><span class="m-sheet__grab" aria-hidden="true"></span>' +
      '<button type="button" class="m-sheet__x" aria-label="Close the lore"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<p class="m-sheet__k"></p><h2 class="m-sheet__hl" id="mSheetHl"></h2><ul class="m-sheet__facts"></ul>' +
      '<button type="button" class="m-sheet__link" data-cursor="Open">Open the Grimoire <span aria-hidden="true">→</span></button></div>';
    document.body.appendChild(sheet);
    var panel = $('.m-sheet__panel', sheet);
    $('.m-sheet__scrim', sheet).addEventListener('click', function () { closeSheet(); });
    $('.m-sheet__x', sheet).addEventListener('click', function () { closeSheet(); });
    $('.m-sheet__link', sheet).addEventListener('click', function () {
      var id = sheet.getAttribute('data-entry');
      closeSheet(true);
      if (window.ISMGrimoire && ISMGrimoire.openEntry) ISMGrimoire.openEntry(id); else window.location.hash = '#grimoire/' + id;
    });
    // swipe down to close (from the grab bar / head / anywhere the list is scrolled to its top)
    var g = null;
    panel.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { g = null; return; }
      g = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: performance.now(), dy: 0, live: false, top: panel.scrollTop <= 0 };
    }, { passive: true });
    panel.addEventListener('touchmove', function (e) {
      if (!g) return;
      var dy = e.touches[0].clientY - g.y, dx = e.touches[0].clientX - g.x;
      if (!g.live) {
        if (dy > 8 && dy > Math.abs(dx) && (g.top || panel.scrollTop <= 0)) { g.live = true; sheet.classList.add('is-drag'); } else return;
      }
      g.dy = Math.max(0, dy);
      panel.style.transform = 'translate3d(0,' + g.dy + 'px,0)';
      var sc = $('.m-sheet__scrim', sheet); if (sc) sc.style.opacity = String(Math.max(0, 1 - g.dy / 360));
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    function end() {
      if (!g) return;
      var gg = g; g = null;
      if (!gg.live) return;
      sheet.classList.remove('is-drag');
      var v = gg.dy / Math.max(1, performance.now() - gg.t);
      panel.style.transform = ''; var sc = $('.m-sheet__scrim', sheet); if (sc) sc.style.opacity = '';
      if (gg.dy > 90 || v > 0.6) closeSheet();
    }
    panel.addEventListener('touchend', end, { passive: true });
    panel.addEventListener('touchcancel', end, { passive: true });
    // pointer (mouse / pen / emulated) swipe on the grab bar + head
    var pd = null;
    panel.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || !e.target.closest('.m-sheet__grab, .m-sheet__k, .m-sheet__hl')) return;
      pd = { y: e.clientY, t: performance.now(), dy: 0 }; try { panel.setPointerCapture(e.pointerId); } catch (x) {}
      sheet.classList.add('is-drag');
    });
    panel.addEventListener('pointermove', function (e) { if (!pd) return; pd.dy = Math.max(0, e.clientY - pd.y); panel.style.transform = 'translate3d(0,' + pd.dy + 'px,0)'; });
    function pend() { if (!pd) return; var p = pd; pd = null; sheet.classList.remove('is-drag'); panel.style.transform = ''; if (p.dy > 90) closeSheet(); }
    panel.addEventListener('pointerup', pend); panel.addEventListener('pointercancel', pend);
    // keep focus inside while open
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = $$('button', sheet).filter(function (b) { return b.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }
  function openSheet(key) {
    var d = loreFor(key);
    if (!d || !sheet) return;
    sheetKey = key; lastFocus = document.activeElement;
    $('.m-sheet__k', sheet).textContent = 'Lore · ' + d.name;
    $('.m-sheet__hl', sheet).textContent = d.tag;
    $('.m-sheet__facts', sheet).innerHTML = d.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    sheet.setAttribute('data-entry', d.entry);
    $('.m-sheet__link', sheet).setAttribute('aria-label', 'Open the Grimoire: ' + d.name);
    $('.m-sheet__panel', sheet).scrollTop = 0;
    body.classList.add('m-sheet-open');
    sheet.classList.add('is-open');
    setTimeout(function () { var x = $('.m-sheet__x', sheet); if (x && sheet.classList.contains('is-open')) x.focus({ preventScroll: true }); }, 60);
  }
  function closeSheet(quiet) {
    if (!sheet || !sheet.classList.contains('is-open')) return;
    sheet.classList.remove('is-open', 'is-drag');
    var p = $('.m-sheet__panel', sheet); if (p) p.style.transform = '';
    var sc = $('.m-sheet__scrim', sheet); if (sc) sc.style.opacity = '';
    body.classList.remove('m-sheet-open');
    sheetKey = '';
    if (!quiet && lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ------------------------------------------------------------ strip measurement */
  var last = { top: -1, H: 0, key: '', alt: '', on: null };
  function chEl() {
    var ci; try { ci = T.chapter(); } catch (e) { return null; }
    return $('.ch[data-ch="' + ci + '"]', stage);
  }
  function stripRect(ch) {
    if (!ch) return null;
    var c = $('.copy', ch); if (!c) return null;
    var cr = c.getBoundingClientRect(), tr = $('.trial', ch), tb = tr ? tr.getBoundingClientRect() : null;
    var H = window.innerHeight;
    var d = $('.tracker'), dr = d ? d.getBoundingClientRect() : null;
    return { top: cr.top, bottom: tb && tb.height > 0 ? tb.bottom : cr.bottom, left: cr.left, right: cr.right, H: H, trialTop: tb ? tb.top : null, dockTop: dr ? dr.top : H };
  }
  function syncRune() {
    if (!rune) return;
    var mob = mq.matches;
    var key = curKey(), d = mob ? loreFor(key) : null;
    var on = !!(mob && ctx.ok && d && !body.classList.contains('ism-ui-hidden'));
    if (on !== last.on) { rune.classList.toggle('is-on', on); last.on = on; }
    if (d && key !== last.key) { rune.setAttribute('aria-label', 'Open the lore: ' + d.name); last.key = key; }
    if (ro) ro.hidden = !(mob && ctx.ok);
  }
  function measure() {
    if (!stage || !mq.matches) return;
    var ch = chEl(), r = stripRect(ch);
    if (r) {
      var top = Math.round(r.top);
      if (top !== last.top || r.H !== last.H) {
        last.top = top; last.H = r.H;
        stage.style.setProperty('--m-st', (top - 2) + 'px');
        $$('.ch', stage).forEach(function (c) { if (c.classList.contains('ch-0') || c.classList.contains('finale')) return; c.style.setProperty('--m-grad-h', Math.ceil(r.H - top + 72) + 'px'); });
      }
      if (ro) ro.style.top = (top + 1) + 'px';
    }
    // depth readout mirrored into the strip
    var altB = $('.rail__ro-alt b'), altU = $('.rail__ro-alt i');
    if (ro && altB) {
      var t = altB.textContent + (altU ? ' ' + altU.textContent : '');
      if (t !== last.alt) { last.alt = t; ro.textContent = ''; ro.appendChild(document.createTextNode(altB.textContent)); if (altU) { var u = document.createElement('i'); u.textContent = altU.textContent; ro.appendChild(u); } }
    }
  }
  /* shed caption lines when a heavy trial would push the strip above ~60% of the screen */
  var fitKey = '', fitSig = '';
  function fitStrips() {
    if (!mq.matches || !stage) return;
    var H = window.innerHeight;
    $$('.ch', stage).forEach(function (ch) {
      if (ch.classList.contains('ch-0') || ch.classList.contains('finale')) return;
      var c = $('.copy', ch); if (!c) return;
      ch.classList.remove('m-t1', 'm-t2');
      if (c.getBoundingClientRect().top / H >= 0.6) return;
      ch.classList.add('m-t1');
      if (c.getBoundingClientRect().top / H >= 0.6) return;
      ch.classList.add('m-t2');
    });
    last.top = -1; measure();
  }
  var fitT = 0;
  function refit() { clearTimeout(fitT); fitT = setTimeout(fitStrips, 60); }
  function tick() { apply(); measure(); if (sheet && sheet.classList.contains('is-open') && curKey() !== sheetKey) closeSheet(true); }

  /* ------------------------------------------------------------ QA hook */
  window.ISM_MOBILE = {
    version: 1,
    strip: function () { var r = stripRect(chEl()); return r; },
    hidden: function () { return body.classList.contains('ism-ui-hidden'); },
    setHidden: function (v) { setHidden(!!v); },
    sheetOpen: function () { return !!(sheet && sheet.classList.contains('is-open')); },
    openSheet: function () { openSheet(curKey()); }, closeSheet: function () { closeSheet(); },
    context: function () { return ctx; }, pref: function () { return pref; }
  };

  /* ------------------------------------------------------------ boot */
  function boot() {
    stage = $('#stage'); T = window.__trials;
    if (!stage || !T || !T.keys) { setTimeout(boot, 80); return; }
    buildPill(); buildRune(); buildSheet();
    (function wait(n) { if (buildEye() || n > 100) return; setTimeout(function () { wait(n + 1); }, 80); })(0);
    if (window.ResizeObserver) { var rz = new ResizeObserver(function () { last.top = -1; measure(); }); rz.observe(stage); }
    window.addEventListener('resize', function () { last.top = -1; measure(); });
    if (mq.addEventListener) mq.addEventListener('change', function () { closeSheet(true); last.top = -1; tick(); });
    window.addEventListener('hashchange', function () { closeSheet(true); });
    if (window.ResizeObserver) { var rz2 = new ResizeObserver(refit); $$('.ch .trial', stage).forEach(function (t) { rz2.observe(t); }); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    window.addEventListener('resize', refit); refit();
    setInterval(tick, 120);
    tick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
