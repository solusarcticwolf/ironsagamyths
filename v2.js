/* =========================================================================
   IRON SAGA MYTHS — v2.0 motion layer (classic script, file:// safe, no modules)
     A. Depth gauge merged into the existing right-hand chapter rail
     B. Scroll-driven type on the existing title blocks (letters slice in, crumble to gold dust on exit)
     C. Lore cards (data-driven, one beat per scene, link into window.ISMGrimoire)
   Everything is driven by the progress that app.js already smooths (__trials.progress()).
   Memory: ONE dust canvas + ONE reusable offscreen sampling canvas, a fixed Float32Array of particles,
   one reused lore card, listeners added once. Style writes are cache-checked.
   ========================================================================= */
(function () {
  'use strict';
  if (window.ISMV2) return;

  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 767px)') : { matches: false };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var range = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var smooth = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  var easeOut = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var fx = function (n) { return (Math.round(n * 10) / 10).toString(); };
  var hash = function (n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  var T = null, B = null, JUMPS = null, CI = null, KEYS = null;
  var stage, railEl, railDots = [];

  /* ------------------------------------------------------------------ *
   * Data
   * ------------------------------------------------------------------ */
  // Per-realm tables (altitude at each scene's dot, lore cards, which cards sit where) come from realms-data.js:
  // Greek's are the original ones, verbatim. Lore `entry` is the Grimoire id; `beat` the local scene progress
  // window in which the card is up.
  var V2CFG = (window.ISM_REALM && window.ISM_REALM.v2) || {};
  var ALT = V2CFG.alt || {};
  var ALT_KEYS = V2CFG.altKeys || [];
  var LORE = V2CFG.lore || {};
  var LORE_BELOW = V2CFG.loreBelow || [], LORE_TOP_RIGHT = V2CFG.loreTopRight || [], LORE_HANDOFF = V2CFG.loreHandoff || 'hades';

  /* ------------------------------------------------------------------ *
   * Scenes (type system)
   * ------------------------------------------------------------------ */
  var SC = [];                       // scene records
  var MAXP = 420;                    // hard cap on dust particles
  var P = new Float32Array(MAXP * 7);  // ox, oy, ny, r1, r2, r3, letterOrder
  var pCount = 0, pOwner = -1, pKey = '';
  var dust = { cv: null, ctx: null, dpr: 1, w: 0, h: 0, dirty: false, active: 0 };
  var off = { cv: null, ctx: null };

  function prepScenes() {
    $$('.ch').forEach(function (ch) {
      var key = ch.getAttribute('data-key');
      var ci = CI[key];
      if (ci == null || key === 'gate') return;
      var host = $('.copy', ch) || $('.finale__head', ch);
      if (!host) return;
      var h = $('.title, .verdict', host);
      var isVerdict = !!(h && h.classList.contains('verdict'));
      var right = host.classList.contains('copy--right');
      var sc = {
        key: key, ci: ci, ch: ch, host: host, h: h, verdict: isVerdict, dirty: true,
        dir: right ? 1 : -1,
        a0: isVerdict ? 0.10 : 0.07, a1: isVerdict ? 0.28 : 0.26,
        b0: isVerdict ? 0.80 : 0.74, b1: isVerdict ? 0.97 : 0.93,
        letters: [], fs: 60, kk: '', els: [], rest: true,
        calm: key === 'web'   // the finale head only fades: sliding letters / lines would cross the legend and the web
      };
      if (!RM && h && !isVerdict) splitHeading(h, sc);
      if (isVerdict && window.MutationObserver) {
        new MutationObserver(function () { sc.dirty = true; sc.kk = ''; }).observe(h, { childList: true });
      }
      // supporting elements slide in at a slight angle, in this order
      var order = ['.kicker', '.caption', '.verdict__line', '.preview', '.record', '.cta-row', '.legend'];
      var d = 0;
      order.forEach(function (sel) {
        $$(sel, host).forEach(function (el) {
          if (el.closest('.trial')) return;
          sc.els.push({ el: el, delay: d, t: '', o: '' });
          d += 0.28;
        });
      });
      SC.push(sc);
    });
  }

  function mkLetter(ch, gold) {
    var s = document.createElement('span');
    s.className = 'v2l' + (gold ? ' v2l--gold' : '');
    s.setAttribute('aria-hidden', 'true');
    s.textContent = ch;
    return s;
  }
  function splitHeading(h, sc) {
    var full = h.textContent.replace(/\s+/g, ' ').trim();
    var frag = document.createDocumentFragment();
    var sr = document.createElement('span');
    sr.className = 'sr-only'; sr.textContent = full;
    frag.appendChild(sr);
    function walk(node, into, gold) {
      Array.prototype.forEach.call(node.childNodes, function (c) {
        if (c.nodeType === 3) {
          c.nodeValue.split(/(\s+)/).forEach(function (tok) {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { into.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            w.className = 'v2w'; w.setAttribute('aria-hidden', 'true');
            for (var i = 0; i < tok.length; i++) w.appendChild(mkLetter(tok[i], gold));
            into.appendChild(w);
          });
        } else if (c.nodeName === 'BR') {
          into.appendChild(document.createElement('br'));
        } else if (c.nodeName === 'EM') {
          var em = document.createElement('em');
          em.className = (c.className ? c.className + ' ' : '') + 'v2-em';
          em.setAttribute('aria-hidden', 'true');
          walk(c, em, true);
          into.appendChild(em);
        }
      });
    }
    walk(h, frag, false);
    h.textContent = '';
    h.appendChild(frag);
    h.setAttribute('data-v2', '1');
  }

  function collectLetters(sc) {
    var h = sc.h;
    var list = h ? $$(sc.verdict ? '.vl' : '.v2l', h) : [];
    sc.letters = list.map(function (el, j) { return { el: el, j: j, c: '', t: '', o: '', ord: 0 }; });
    var n = sc.letters.length;
    // crumble order: a fixed shuffle so the dust does not just sweep left to right
    sc.letters.forEach(function (L, j) { L.ord = n > 1 ? clamp(0.55 * (j / (n - 1)) + 0.45 * hash(j + sc.ci * 17), 0, 1) : 0; });
    var ord = sc.letters.map(function (L) { return L.ord; }).sort(function (a, b) { return a - b; });
    sc.letters.forEach(function (L) { L.ord = n > 1 ? ord.indexOf(L.ord) / (n - 1) : 0; });
    sc.fs = h ? parseFloat(getComputedStyle(h).fontSize) || 60 : 60;
    sc.dirty = false; sc.kk = '';
    if (pOwner === sc.ci) pOwner = -1;
  }

  var S_IN = 0.9, S_OUT = 0.8;
  function setLetter(L, tf, cp, op) {
    var e = L.el;
    if (L.t !== tf) { e.style.transform = tf; L.t = tf; }
    if (L.c !== cp) { e.style.clipPath = cp; e.style.webkitClipPath = cp; L.c = cp; }
    if (L.o !== op) { e.style.opacity = op; L.o = op; }
  }

  function applyLetters(sc, ip, op) {
    var Ls = sc.letters, n = Ls.length, fs = sc.fs;
    for (var j = 0; j < n; j++) {
      var L = Ls[j];
      var u = n > 1 ? j / (n - 1) : 0;
      var ti = clamp(ip * (1 + S_IN) - S_IN * u, 0, 1);
      var to = clamp(op * (1 + S_OUT) - S_OUT * L.ord, 0, 1);
      if (to >= 1) { setLetter(L, 'none', 'inset(0 0 100% 0)', '0'); continue; }
      if (ti <= 0) { setLetter(L, 'none', 'none', '0'); continue; }
      if (ti >= 1 && to <= 0) { setLetter(L, '', '', ''); continue; }
      var dir = j % 2 ? 1 : -1;
      var tf = '', cp = '', o = 1;
      if (to > 0) {
        // crumble: the letter is eaten from the bottom up while the same pixels leave as dust
        var te = to;
        tf = sc.calm ? '' : 'translate3d(' + fx(dir * te * 0.05 * fs) + 'px,' + fx(te * te * 0.1 * fs) + 'px,0) rotate(' + fx(dir * te * 2) + 'deg)';
        cp = 'inset(0 0 ' + fx(clamp(te * 105, 0, 100)) + '% 0)';
        o = 1 - smooth(range(te, 0.8, 1));
      } else {
        // slice in: even letters arrive from above showing their lower part, odd from below showing the upper part
        var k = sc.calm ? 0 : 1 - easeOut(ti);
        tf = 'translate3d(' + fx(-dir * k * 0.16 * fs) + 'px,' + fx(dir * k * 0.55 * fs) + 'px,0) rotate(' + fx(-dir * k * 7) + 'deg)';
        cp = dir < 0 ? 'inset(' + fx(k * 100) + '% -6% 0 -6%)' : 'inset(0 -6% ' + fx(k * 100) + '% -6%)';
        o = clamp(ti * 3, 0, 1);
      }
      setLetter(L, tf, cp, o >= 0.999 ? '' : o.toFixed(3));
    }
  }

  function applyEls(sc, ip, op) {
    var sx = sc.dir;
    for (var i = 0; i < sc.els.length; i++) {
      var d = sc.els[i];
      var dl = clamp(d.delay / 2, 0, 1);
      var ti = clamp(ip * 1.5 - 0.5 * dl, 0, 1);
      var to = clamp(op * 1.4 - 0.4 * dl, 0, 1);
      var tf, o;
      if (ti >= 1 && to <= 0) { tf = ''; o = ''; }
      else {
        var e = easeOut(ti), k = sc.calm ? 0 : 1 - e;
        tf = 'translate3d(' + fx(sx * -k * 54) + 'px,' + fx(k * 22 - smooth(to) * (sc.calm ? 0 : 16)) + 'px,0) rotate(' + fx(sx * k * 1.7) + 'deg)';
        o = (clamp(e * 1.4, 0, 1) * (1 - smooth(to))).toFixed(3);
      }
      if (d.t !== tf) { d.el.style.transform = tf; d.t = tf; }
      if (d.o !== o) { d.el.style.opacity = o; d.o = o; }
      var anim = tf !== '' ? '1' : '';
      if (d.a !== anim) { if (anim) d.el.setAttribute('data-v2s', '1'); else d.el.removeAttribute('data-v2s'); d.a = anim; }
    }
  }

  /* ---- dust ---- */
  function ensureDust() {
    if (dust.cv || RM) return;
    var cv = document.createElement('canvas');
    cv.id = 'v2Dust'; cv.setAttribute('aria-hidden', 'true');
    stage.appendChild(cv);
    dust.cv = cv; dust.ctx = cv.getContext('2d');
    off.cv = document.createElement('canvas'); off.ctx = off.cv.getContext('2d', { willReadFrequently: true });
    sizeDust();
  }
  function sizeDust() {
    if (!dust.cv) return;
    var w = Math.max(1, window.innerWidth), h = Math.max(1, stage.clientHeight || window.innerHeight);
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w === dust.w && h === dust.h && dpr === dust.dpr) return;
    dust.w = w; dust.h = h; dust.dpr = dpr;
    dust.cv.width = Math.round(w * dpr); dust.cv.height = Math.round(h * dpr);
    dust.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dust.dirty = true; pOwner = -1;
  }
  function restRect(el) {
    var op = el.offsetParent || stage, r = op.getBoundingClientRect();
    return { x: r.left + (op.clientLeft || 0) + el.offsetLeft, y: r.top + (op.clientTop || 0) + el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
  }
  function buildDust(sc) {
    pCount = 0; pOwner = sc.ci;
    var Ls = sc.letters, n = Ls.length; if (!n || !off.ctx) return;
    var per = clamp(Math.floor(MAXP / n), 6, 22);
    var c = off.ctx;
    for (var j = 0; j < n && pCount < MAXP; j++) {
      var L = Ls[j], el = L.el, r = restRect(el);
      var ch = el.textContent; if (!ch || /\s/.test(ch) || r.w < 2 || r.h < 2) continue;
      var cs = getComputedStyle(el);
      var pw = Math.min(260, Math.ceil(r.w) + 8), ph = Math.min(260, Math.ceil(r.h) + 8);
      if (off.cv.width < pw) off.cv.width = pw; if (off.cv.height < ph) off.cv.height = ph;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, off.cv.width, off.cv.height);
      var fs = parseFloat(cs.fontSize) || 40;
      c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
      c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
      var m = c.measureText(ch);
      var asc = m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : fs * 0.8;
      var dsc = m.fontBoundingBoxDescent != null ? m.fontBoundingBoxDescent : fs * 0.2;
      c.fillText(ch, 4, 4 + (r.h - (asc + dsc)) / 2 + asc);
      var img = c.getImageData(0, 0, pw, ph).data;
      var cand = [], x, y;
      for (y = 0; y < ph; y += 2) for (x = 0; x < pw; x += 2) if (img[(y * pw + x) * 4 + 3] > 110) cand.push(x, y);
      var m2 = cand.length / 2; if (!m2) continue;
      var take = Math.min(per, m2);
      for (var q = 0; q < take && pCount < MAXP; q++) {
        var idx = Math.floor(hash(j * 31 + q * 7.3 + sc.ci) * m2) * 2;
        var o = pCount * 7;
        P[o] = r.x + cand[idx] - 4; P[o + 1] = r.y + cand[idx + 1] - 4;
        P[o + 2] = clamp((cand[idx + 1] - 4) / Math.max(1, r.h), 0, 1);
        P[o + 3] = hash(j * 5.1 + q * 1.7 + 2); P[o + 4] = hash(j * 3.3 + q * 9.1 + 5); P[o + 5] = hash(j * 8.7 + q * 2.3 + 9);
        P[o + 6] = j;
        pCount++;
      }
    }
  }
  function drawDust(sc, op) {
    var c = dust.ctx, n = sc.letters.length, active = 0;
    c.clearRect(0, 0, dust.w, dust.h);
    var fs = sc.fs;
    for (var b = 0; b < 2; b++) {
      c.fillStyle = b ? 'rgb(190,142,70)' : 'rgb(246,222,150)';
      for (var i = 0; i < pCount; i++) {
        var o = i * 7, ny = P[o + 2];
        if ((ny >= 0.5 ? 1 : 0) !== b) continue;
        var L = sc.letters[P[o + 6]]; if (!L) continue;
        var to = clamp(op * (1 + S_OUT) - S_OUT * L.ord, 0, 1);
        var u0 = (1 - ny) / 1.05 + P[o + 3] * 0.06;
        var a = clamp((to - u0) / 0.5, 0, 1);
        if (to <= u0 || a >= 1) continue;
        active++;
        var rise = -0.5 * a + 1.4 * a * a;
        var x = P[o] + (P[o + 4] - 0.35) * a * fs * 0.9 + Math.sin(a * 5 + P[o + 5] * 6) * 5;
        var y = P[o + 1] + rise * fs * (0.5 + P[o + 5] * 0.5);
        var s = (1.1 + P[o + 3] * 1.9) * (1 - 0.45 * a);
        c.globalAlpha = Math.pow(1 - a, 1.3) * 0.95;
        c.fillRect(x, y, s, s);
      }
    }
    c.globalAlpha = 1;
    dust.active = active; dust.dirty = true;
  }

  /* ---- scene tick ---- */
  // smoke cut: the destination title is held blank under the smoke, then writes itself in as it clears
  var CT = { ci: -1, hold: false, t: 0 }, CT_DUR = 1100;
  function tickType(p) {
    var curOut = null, outAmt = 0, ctK = 1;
    if (CT.ci >= 0) {
      ctK = CT.hold ? 0 : clamp((performance.now() - CT.t) / CT_DUR, 0, 1);
      ctK = ctK * ctK * (3 - 2 * ctK);
      if (!CT.hold && ctK >= 1) CT.ci = -1;
    }
    for (var i = 0; i < SC.length; i++) {
      var sc = SC[i];
      var ip, op;
      if (sc.key === 'web') {
        var wb = B[sc.ci];
        ip = range(p, wb + 0.004, wb + 0.034); op = 0;
        if (!RM && T.fin() === 'running') ip = Math.min(ip, smooth(range(T.finT(), 0, 0.20)));
        else if (!RM && (T.guided && T.guided().on) && T.guided().ci === CI.web) ip = 0;
      } else {
        var lp = (p - B[sc.ci]) / (B[sc.ci + 1] - B[sc.ci]);
        ip = range(lp, sc.a0, sc.a1); op = range(lp, sc.b0, sc.b1);
      }
      if (sc.ci === CT.ci) ip = Math.min(ip, ctK);
      sc.ip = ip; sc.op = op;
      if (RM) continue;
      var kk = ((ip * 4000) | 0) + ':' + ((op * 4000) | 0);
      if (sc.dirty) collectLetters(sc);
      if (kk === sc.kk) { if (op > 0 && op < 1) { curOut = sc; outAmt = op; } continue; }
      sc.kk = kk;
      if (sc.letters.length) applyLetters(sc, ip, op);
      applyEls(sc, ip, op);
      if (op > 0 && op < 1) { curOut = sc; outAmt = op; }
    }
    if (RM) return;
    if (curOut && dust.cv) {
      if (pOwner !== curOut.ci || pKey !== curOut.letters.length + '|' + dust.w + '|' + dust.h) {
        buildDust(curOut); pKey = curOut.letters.length + '|' + dust.w + '|' + dust.h;
      }
      drawDust(curOut, outAmt);
    } else if (dust.dirty && dust.ctx) {
      dust.ctx.clearRect(0, 0, dust.w, dust.h); dust.dirty = false; dust.active = 0;
    }
  }

  /* ------------------------------------------------------------------ *
   * A. Depth gauge
   * ------------------------------------------------------------------ */
  var G = { mp: 0, vel: 0, y: -1, h: 0, alt: '', st: '', lab: '', ro: null, labEl: null, altEl: null, stEl: null, mk: null, fill: null, last: 0, ci: -1, alti: 0 };

  function buildGauge() {
    railEl = $('.rail'); if (!railEl) return;
    railDots = $$('.rail__dot', railEl);
    railDots.forEach(function (d, i) { d.style.setProperty('--ri', i); });
    var ticks = document.createElement('div'); ticks.className = 'rail__ticks'; ticks.setAttribute('aria-hidden', 'true');
    var fill = document.createElement('div'); fill.className = 'rail__fill'; fill.setAttribute('aria-hidden', 'true');
    var mk = document.createElement('div'); mk.className = 'rail__mk'; mk.setAttribute('aria-hidden', 'true');
    mk.innerHTML = '<i class="rail__orb"></i><div class="rail__ro"><span class="rail__ro-lab"></span><span class="rail__ro-alt"><b></b><i>m</i></span><span class="rail__ro-st"></span></div>';
    railEl.insertBefore(ticks, railEl.firstChild);
    railEl.appendChild(fill); railEl.appendChild(mk);
    G.mk = mk; G.fill = fill; G.ro = $('.rail__ro', mk);
    G.labEl = $('.rail__ro-lab', mk); G.altEl = $('.rail__ro-alt b', mk); G.stEl = $('.rail__ro-st', mk);
    G.h = railEl.clientHeight;
  }
  function altAt(mp) {
    // piecewise between the dots (same anchors the dots jump to), eased
    var kF = ALT_KEYS[0], kL = ALT_KEYS[ALT_KEYS.length - 1];
    var a1 = JUMPS[CI[kF]], aN = JUMPS[CI[kL]];
    if (mp <= a1) return ALT[kF];
    if (mp >= aN) return ALT[kL];
    for (var k = 0; k < ALT_KEYS.length - 1; k++) {
      var A = JUMPS[CI[ALT_KEYS[k]]], Bn = JUMPS[CI[ALT_KEYS[k + 1]]];
      if (mp >= A && mp < Bn) return ALT[ALT_KEYS[k]] + (ALT[ALT_KEYS[k + 1]] - ALT[ALT_KEYS[k]]) * easeInOut(range(mp, A, Bn));
    }
    return ALT[kL];
  }
  function yFrac(mp) {
    var n = JUMPS.length;
    if (mp <= JUMPS[0]) return 0;
    for (var k = 0; k < n - 1; k++) if (mp < JUMPS[k + 1]) return (k + range(mp, JUMPS[k], JUMPS[k + 1])) / (n - 1);
    return 1;
  }
  function fmtAlt(a) {
    var r = Math.round(a);
    return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r).toLocaleString('en-US');
  }
  function tickGauge(p, dt) {
    if (!G.mk) return;
    // time-based critically damped follow: glides, carries a little inertia, never snaps
    if (RM) { G.mp = p; G.vel = 0; }
    else {
      var st = 0.2, om = 2 / st, x = om * dt, ex = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      var ch = G.mp - p, tmp = (G.vel + om * ch) * dt;
      G.vel = (G.vel - om * tmp) * ex;
      G.mp = p + (ch + tmp) * ex;
      if (Math.abs(G.mp - p) < 1e-5 && Math.abs(G.vel) < 1e-4) { G.mp = p; G.vel = 0; }
    }
    var finNow = stage.classList.contains('in-finale') && !stage.classList.contains('v2-rail-hold');
    if (finNow !== G.fin) { G.fin = finNow; document.body.classList.toggle('v2-finale', finNow); G.h = 0; G.y = ''; }
    if (G.h < 4) G.h = railEl.clientHeight;
    var yf = yFrac(G.mp), y = yf * G.h;
    var ys = y.toFixed(2);
    if (ys !== G.y) {
      G.y = ys; G.yn = y; G.yf = yf;
      G.mk.style.transform = 'translate3d(0,' + ys + 'px,0)';
      G.fill.style.transform = 'scaleY(' + yf.toFixed(4) + ')';
    }
    var alt = altAt(G.mp), at = fmtAlt(alt);
    if (at !== G.alt) { G.alt = at; G.altEl.textContent = at; G.alti = Math.round(alt); }
    var st;
    if (V2CFG.status) { st = V2CFG.status[V2CFG.status.length - 1][1]; for (var si0 = 0; si0 < V2CFG.status.length; si0++) if (alt >= V2CFG.status[si0][0]) { st = V2CFG.status[si0][1]; break; } }
    else st = alt >= 0 ? (V2CFG.statusUp || 'On the heights of Olympus') : (V2CFG.statusDown || 'Descending into the underworld');
    if (st !== G.st) { G.st = st; G.stEl.textContent = st; }
    var ci = T.chapter();
    if (ci !== G.ci) {
      G.ci = ci;
      var sp = railDots[ci] && $('span', railDots[ci]);
      var previousLab = G.lab;
      G.lab = railDots[ci] && railDots[ci].getAttribute('data-ro') || (sp ? sp.textContent : '');
      G.labEl.textContent = G.lab;
      var oldLab = G.ro.querySelector('.rail__ro-old');
      if (oldLab) oldLab.remove();
      if (previousLab && previousLab !== G.lab && !RM && G.labEl.animate) {
        var ghost = document.createElement('span');
        ghost.className = 'rail__ro-lab rail__ro-old';
        ghost.textContent = previousLab;
        G.ro.appendChild(ghost);
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, easing: 'ease-in-out', fill: 'forwards' });
        G.labEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-in-out' });
        setTimeout(function () { ghost.remove(); }, 300);
      }
    }
  }

  /* ------------------------------------------------------------------ *
   * C. Lore cards
   * ------------------------------------------------------------------ */
  var lore = { el: null, key: '', in: false, open: false, expY: 0, defer: 0, spot: null, kEl: null, hlEl: null, fEl: null, lEl: null, hEl: null, cur: null,
    shownAt: 0, hover: false, focus: false, seenKey: '', ciSeen: -1, chk: 0 };
  var DWELL = 4600;   // a card stays up at least this long (ms) unless the next scene's card replaces it

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function buildLore() {
    var el = document.createElement('aside');
    el.className = 'v2-lore'; el.id = 'v2Lore';
    el.setAttribute('aria-label', 'Lore');
    el.innerHTML = '<button type="button" class="v2-lore__head" aria-expanded="true" tabindex="-1"><span class="v2-lore__k"></span><span class="v2-lore__hl"></span><i class="v2-lore__chev" aria-hidden="true"></i></button>' +
      '<ul class="v2-lore__facts"></ul><a class="v2-lore__link" href="#grimoire" data-cursor="Open">Read in the Grimoire <span aria-hidden="true">→</span></a>';
    stage.appendChild(el);
    lore.el = el; lore.kEl = $('.v2-lore__k', el); lore.hlEl = $('.v2-lore__hl', el); lore.fEl = $('.v2-lore__facts', el); lore.lEl = $('.v2-lore__link', el); lore.hEl = $('.v2-lore__head', el);
    el.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.v2-lore__link');
      if (a) {
        e.preventDefault();
        var id = a.getAttribute('data-entry');
        if (window.ISMGrimoire && window.ISMGrimoire.openEntry) window.ISMGrimoire.openEntry(id);
        else window.location.hash = '#grimoire/' + id;
        return;
      }
      if (mqMobile.matches && e.target.closest('.v2-lore__head')) setOpen(!lore.open);
    });
    // hover / keyboard focus keep the card up; leaving restarts a short grace period
    el.addEventListener('pointerenter', function () { lore.hover = true; });
    el.addEventListener('pointerleave', function () { lore.hover = false; lore.shownAt = Math.max(lore.shownAt, performance.now() - DWELL + 1500); });
    el.addEventListener('focusin', function () { lore.focus = true; });
    el.addEventListener('focusout', function () { lore.focus = false; lore.shownAt = Math.max(lore.shownAt, performance.now() - DWELL + 1500); });
  }
  function setOpen(v) {
    lore.open = v;
    lore.el.classList.toggle('is-open', v);
    lore.hEl.setAttribute('aria-expanded', mqMobile.matches ? (v ? 'true' : 'false') : 'true');
    if (v) lore.expY = window.scrollY;
    if (lore.in) placeLore();
  }
  function writeLore(refs, d) {
    refs.k.textContent = 'Lore · ' + d.name;
    refs.hl.textContent = d.tag;
    refs.f.innerHTML = d.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
  }
  function fillLore(key) {
    var d = LORE[key]; lore.cur = d; lore.key = key;
    writeLore({ k: lore.kEl, hl: lore.hlEl, f: lore.fEl }, d);
    lore.lEl.setAttribute('href', '#grimoire/' + d.entry);
    lore.lEl.setAttribute('data-entry', d.entry);
    lore.lEl.setAttribute('aria-label', 'Read in the Grimoire: ' + d.name);
    if (lore.open) { lore.open = false; lore.el.classList.remove('is-open'); }
  }
  // One stable card height: the tallest lore entry of this realm at the current width and type scale.
  // Measured on a hidden twin, so the visible card never resizes between scenes or while scrolling.
  function sizeLore() {
    if (!lore.el) return;
    var twin = lore.el.cloneNode(true);
    twin.removeAttribute('id'); twin.className = 'v2-lore v2-lore--twin'; twin.style.minHeight = '0px';
    twin.setAttribute('aria-hidden', 'true');
    stage.appendChild(twin);
    var refs = { k: $('.v2-lore__k', twin), hl: $('.v2-lore__hl', twin), f: $('.v2-lore__facts', twin) };
    var cs = getComputedStyle(twin), max = 0;
    for (var k in LORE) { if (!LORE.hasOwnProperty(k)) continue; writeLore(refs, LORE[k]); max = Math.max(max, twin.offsetHeight); }
    // Same height in every realm: measure the other realms' entries too.
    var allRealms = window.ISM_REALMS || {};
    Object.keys(allRealms).forEach(function (rid) {
      var rr = allRealms[rid], entries = rr && rr.v2 && rr.v2.lore;
      if (!entries || entries === LORE) return;
      Object.keys(entries).forEach(function (ek) { writeLore(refs, entries[ek]); max = Math.max(max, twin.offsetHeight); });
    });
    var pad = cs.boxSizing === 'border-box' ? 0 : parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    stage.removeChild(twin);
    lore.el.style.minHeight = Math.ceil(max - pad) + 'px'; lore.mh = lore.el.style.minHeight;
  }
  function visRect(el) {
    if (!el) return null;
    var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return null;
    var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
    return r;
  }
  // Layout (rest) rectangle, ignoring the scroll-scrubbed transforms, so placement never depends on scroll position.
  function layoutRect(el) {
    if (!el || !el.offsetWidth || !el.offsetHeight) return null;
    var cs = getComputedStyle(el); if (cs.display === 'none') return null;
    var x = 0, y = 0, o = el;
    while (o && o !== stage && o !== document.body) { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; }
    var sr = stage.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    return { left: sr.left + x, top: sr.top + y, right: sr.left + x + w, bottom: sr.top + y + h, width: w, height: h };
  }
  function padPx() {
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad'));
    if (!(v > 0)) v = mqMobile.matches ? 16 : clamp(window.innerWidth * 0.032, 18, 48);   // --pad is a clamp() on desktop
    return v;
  }
  // horizontal breathing room kept between the caption and the depth readout / rail (≈140 px at 1440)
  function loreGap() { return Math.round(clamp(window.innerWidth * 140 / 1440, 96, 200)); }
  function loreObstacles(sec) {
    var obs = [];
    $$('.kicker, .title, .verdict, .caption, .verdict__line, .preview, .record, .cta-row, .legend, .trial, .drop.is-on', sec).forEach(function (e) {
      if (e.closest('.trial') && !e.classList.contains('trial')) return;
      var r = layoutRect(e); if (r) obs.push(r);
    });
    return obs;
  }
  function loreBounds() {
    var W = window.innerWidth, H = window.innerHeight, mob = mqMobile.matches;
    var nav = $('.ism-nav'), navB = nav ? nav.getBoundingClientRect().bottom : 60;
    var dockTop = H;
    ['.tracker', '.skip', '.ism-seal-fab'].forEach(function (s) { var r = visRect($(s)); if (r) dockTop = Math.min(dockTop, r.top); });
    var rail = railEl ? railEl.getBoundingClientRect() : null;
    var edge = W;
    if (rail && rail.width) edge = rail.left;
    if (!mob && G.ro) { var ro = G.ro.getBoundingClientRect(); if (ro.width) edge = Math.min(edge, ro.left - 20); }
    var pad = padPx();
    if (mob) return { W: W, H: H, top: navB + 16, bot: dockTop - 14, left: pad, right: edge - 8 };
    // Desktop obsidian plate extends 16px above and below the lore text and 22px to its right.
    // 28px more breathing room between the navigation bar and top-anchored lore plates.
    return { W: W, H: H, top: navB + 50, bot: dockTop - 30, left: pad, right: edge - loreGap() - 22 };
  }
  function loreBelowPreview() { return LORE_BELOW.indexOf(lore.key) >= 0; }
  function loreTopRight() { return LORE_TOP_RIGHT.indexOf(lore.key) >= 0; }
  function resetLoreLayout(el) {
    el.classList.remove('v2-lore--below', 'v2-lore--right');
    el.style.width = '';
  }
  function placeCustomLore(ch, bd) {
    var el = lore.el;
    function plate(x, y) {
      var s = getComputedStyle(el, '::after');
      var w = el.offsetWidth - parseFloat(s.left) - parseFloat(s.right);
      var top = parseFloat(s.top), bottom = parseFloat(s.bottom);
      return { w: w, top: top, bottom: bottom, h: el.offsetHeight - top - bottom };
    }
    function finish(x, y) {
      var pl = plate();
      lore.spot = { x: Math.round(x), y: Math.round(y - pl.top) };
      el.style.left = lore.spot.x + 'px'; el.style.top = lore.spot.y + 'px';
      return true;
    }
    function intersects(a, b, gap) {
      return a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap;
    }
    var nav = $('.ism-nav'), navB = nav ? nav.getBoundingClientRect().bottom : 60;
    var pad = padPx();

    if (loreBelowPreview()) {
      var preview = $('.preview', ch.ch);
      var pv = layoutRect(preview);
      if (!pv) return null;
      var dock = window.innerHeight;
      ['.tracker', '.skip', '.ism-seal-fab'].forEach(function (sel) {
        var r = visRect($(sel)); if (r) dock = Math.min(dock, r.top);
      });
      el.classList.add('v2-lore--below');
      var pl = plate();
      var y = pv.bottom + 18, maxY = dock - 14 - pl.h;
      // Only on extremely short desktop windows: keep the card inside the viewport above the dock.
      if (y > maxY) y = Math.max(navB + 36, maxY);
      return finish(pv.left, y);
    }

    if (loreTopRight()) {
      el.classList.add('v2-lore--right');
      var rail = railEl ? railEl.getBoundingClientRect() : null;
      var right = rail && rail.width ? rail.left - 24 : bd.W - pad;
      var plr = plate();
      var top = navB + 52;
      var obstacles = loreObstacles(ch.ch);
      var ro = null;
      if (G.ro) {
        var rr = G.ro.getBoundingClientRect();
        if (rr.width) ro = { l: rr.left - 20, r: rr.right, t: rr.top - 14, b: rr.bottom + 14 };
      }
      var candidates = [{ right: right, top: top }];
      if (ro) {
        candidates.push({ right: Math.min(right, ro.l - 24), top: top });
      }
      for (var c = 0; c < candidates.length; c++) {
        var cd = candidates[c], x = cd.right - plr.w;
        var box = { l: x, r: cd.right, t: cd.top, b: cd.top + plr.h };
        var blocked = ro && intersects(box, ro, 16);
        for (var o = 0; o < obstacles.length && !blocked; o++) {
          var ob = obstacles[o];
          if (intersects(box, { l: ob.left, r: ob.right, t: ob.top, b: ob.bottom }, 12)) blocked = true;
        }
        if (!blocked && x >= pad) return finish(x, cd.top);
      }
      // Fall back to the normal placement if this viewport leaves no room at the upper right.
      resetLoreLayout(el);
      return null;
    }
    return null;
  }

  // Desktop placement is decided once per scene and viewport size, then reused, so a card always returns to exactly the same spot.
  var placeCache = {}, placeSig = '';
  // Does the card (at rest, where it is placed now) clear the scene's text, panels, the dock row and the nav?
  function loreClear() {
    var ch = SC.filter(function (s) { return s.ci === T.chapter(); })[0]; if (!ch || !lore.el) return true;
    var r0 = layoutRect(lore.el); if (!r0) return true;
    var nav = $('.ism-nav'), navB = nav ? nav.getBoundingClientRect().bottom : 60;
    var dockTop = window.innerHeight;
    ['.tracker', '.skip', '.ism-seal-fab'].forEach(function (s) { var r = visRect($(s)); if (r) dockTop = Math.min(dockTop, r.top); });
    if (r0.top < navB + 4 || r0.bottom > dockTop - 6) return false;
    var obs = loreObstacles(ch.ch), i, sp = 6;
    if (G.ro) { var rr = G.ro.getBoundingClientRect(); if (rr.width > 4) obs.push({ left: rr.left - 8, right: rr.right + 8, top: rr.top - 8, bottom: rr.bottom + 8 }); }
    for (i = 0; i < obs.length; i++) { var r = obs[i]; if (r0.left < r.right + sp && r0.right > r.left - sp && r0.top < r.bottom + sp && r0.bottom > r.top - sp) return false; }
    return true;
  }
  var LORE_TIERS = ['', 'is-tight', 'is-mini'];
  function setLoreTier(t) {
    var el = lore.el;
    el.classList.remove('is-tight', 'is-mini');
    if (t) el.classList.add(LORE_TIERS[t]);
    el.style.minHeight = t ? '0px' : (lore.mh || '');
  }
  // Desktop: the card keeps its full text when it has room; on a short window it sheds facts, then the link, and
  // when even the headline cannot sit clear of the scene's text it is not shown (it can never cover other text).
  function placeLore() {
    var mob = mqMobile.matches;
    if (mob) { setLoreTier(0); return placeLoreNow2(); }
    var c = placeCache[lore.key], t;
    if (c && c.fail) return false;
    if (c) { setLoreTier(c.tier || 0); return placeLoreNow2(); }
    // a realm may start a scene's card on a slimmer tier (V2CFG.loreTier[key]) so it sits clear of the art (Norse Thor / Loki)
    for (t = (V2CFG.loreTier && V2CFG.loreTier[lore.key]) || 0; t < LORE_TIERS.length; t++) {
      setLoreTier(t);
      if (placeLoreNow2() && loreClear()) { placeCache[lore.key].tier = t; return true; }
      delete placeCache[lore.key];
    }
    setLoreTier(0);
    placeCache[lore.key] = { fail: true };
    return false;
  }
  function placeLoreNow2() {
    var r = placeLoreNow();
    if (r && !mqMobile.matches && lore.spot) {
      placeCache[lore.key] = { x: lore.el.style.left, y: lore.el.style.top, cls: lore.el.classList.contains('v2-lore--below') ? 'below' : lore.el.classList.contains('v2-lore--right') ? 'right' : '', spot: lore.spot, tier: (placeCache[lore.key] && placeCache[lore.key].tier) || 0 };
    }
    return r;
  }
  function placeLoreNow() {
    var el = lore.el, mob = mqMobile.matches;
    resetLoreLayout(el);
    var sig = window.innerWidth + 'x' + window.innerHeight + (mob ? 'm' : 'd');
    if (sig !== placeSig) { placeSig = sig; placeCache = {}; }
    var hit0 = !mob && placeCache[lore.key];
    if (hit0 && !hit0.fail) {
      if (hit0.cls) el.classList.add('v2-lore--' + hit0.cls);
      el.style.left = hit0.x; el.style.top = hit0.y; lore.spot = hit0.spot;
      return true;
    }
    var ch = SC[T.chapter()] && SC.filter(function (s) { return s.ci === T.chapter(); })[0];
    if (!ch) return false;
    if (!mob && (loreBelowPreview() || loreTopRight())) {
      var custom = placeCustomLore(ch, loreBounds());
      if (custom !== null) return custom;
    }
    var w = el.offsetWidth, h = el.offsetHeight, gap = 18, bd = loreBounds();
    var obs = loreObstacles(ch.ch);
    function hit(x, y) {
      if (x < bd.left - 1 || x + w > bd.right + 1 || y < bd.top - 1 || y + h > bd.bot + 1) return true;
      for (var i = 0; i < obs.length; i++) {
        var r = obs[i];
        var pr = mob ? 0 : 22, py = mob ? 0 : 16, space = mob ? gap : 8;
        if (x < r.right + space && x + w + pr > r.left - space && y - py < r.bottom + space && y + h + py > r.top - space) return true;
      }
      return false;
    }
    var spot = null, x, y;
    if (mob) {
      x = bd.left;
      for (y = bd.bot - h; y >= bd.top; y -= 6) if (!hit(x, y)) { spot = { x: x, y: y }; break; }
    } else {
      // upper-left first; then further right along the top band; then lower down
      var xs = [bd.left], span = bd.right - w - bd.left;
      if (span > 0) { xs.push(bd.left + span * 0.33, bd.left + span * 0.66, bd.left + span); }
      for (y = bd.top; y + h <= bd.bot && !spot; y += 12) {
        for (var s = 0; s < xs.length; s++) if (!hit(xs[s], y)) { spot = { x: xs[s], y: y }; break; }
      }
    }
    if (!spot) return false;
    lore.spot = spot;
    el.style.left = Math.round(spot.x) + 'px'; el.style.top = Math.round(spot.y) + 'px';
    return true;
  }
  // does the card (where it is now) collide with the current scene's titles / panels?
  function loreStillClear() {
    var ch = SC.filter(function (s) { return s.ci === T.chapter(); })[0]; if (!ch || !lore.spot) return false;
    var r0 = lore.el.getBoundingClientRect(), bd = loreBounds(), obs = loreObstacles(ch.ch);
    if (r0.right > bd.right + 2 || r0.bottom > bd.bot + 2) return false;
    var mob = mqMobile.matches, pr = mob ? 0 : 22, py = mob ? 0 : 16, space = mob ? 8 : 4;
    for (var i = 0; i < obs.length; i++) { var r = obs[i]; if (r0.left < r.right + space && r0.right + pr > r.left - space && r0.top - py < r.bottom + space && r0.bottom + py > r.top - space) return false; }
    return true;
  }
  function loreBlocked() {
    var bc = document.body.classList;
    if (bc.contains('ism-grim-open') || bc.contains('gate-locked') || bc.contains('v2-cutting')) return true;
    var m = $('#modal'); if (m && !m.hidden) return true;
    var f = $('#forge'); if (f && !f.hidden) return true;
    return false;
  }
  function hideLore() {
    lore.in = false; lore.defer = 0;
    lore.el.classList.remove('is-in');
    if (lore.open) setOpen(false);
  }
  function tickLore(p) {
    if (!lore.el) return;
    var now = performance.now();
    var ci = T.chapter(), key = KEYS[ci], d = LORE[key];
    if (ci !== lore.ciSeen) { lore.ciSeen = ci; lore.seenKey = ''; }      // a new visit to a scene

    // Each caption belongs to one scene. Neither dwell time, hover nor focus carries it across a boundary.
    if (lore.key && lore.key !== key && (lore.in || lore.hover || lore.focus)) {
      var wasIn = lore.in;
      lore.hover = false; lore.focus = false;
      if (lore.el.contains(document.activeElement)) document.activeElement.blur();
      lore.el.classList.add('is-leaving');
      hideLore();
      if (wasIn) lore.leaveUntil = now + 400;
    }
    // threads polish: the Hades -> Threads iris starts half a wipe before the web chapter is current,
    // so the Hades lore card leaves as soon as the iris begins instead of lingering over the portal.
    // The automatic finale glide can begin earlier than the iris and speed through it,
    // so start the last card's fade well before the depth readout moves up.
    var fg = T.guided && T.guided();
    var finaleGlide = !!(fg && fg.on && fg.kind === 'finale' && fg.to > fg.from);
    var finalExit = ci === CI.web - 1 &&
      (finaleGlide || (p - B[ci]) / (B[CI.web] - B[ci]) >= 0.78 || stage.classList.contains('in-finale'));
    if (lore.in && ((lore.key === key && finalExit) ||
        (lore.key === LORE_HANDOFF && T.wipe && p >= B[CI.web] - T.wipe / 2))) {
      lore.el.classList.add('is-leaving'); hideLore(); lore.leaveUntil = now + 400;
    }
    if (key === 'web' && lore.in) {
      lore.el.classList.add('is-leaving'); hideLore(); lore.leaveUntil = now + 400;
    }
    // Begin the exit just before the scene boundary so the card is gone when the next scene begins.
    if (lore.in && lore.key === key && B[ci + 1] != null) {
      var endFrac = (p - B[ci]) / (B[ci + 1] - B[ci]);
      if (endFrac >= 0.93 || endFrac < 0) {
        lore.el.classList.add('is-leaving'); hideLore(); lore.leaveUntil = now + 400;
      }
    }
    if (loreBlocked()) { if (lore.in) hideLore(); return; }

    var guided = T.guided && T.guided();
    var want = false;
    if (d) {
      var lp = (p - B[ci]) / (B[ci + 1] - B[ci]);
      // in the beat, after the title settles; or the beat was skipped by a fast scroll
      // and this visit hasn't shown its card yet
      want = lp >= d.beat[0] && (lp <= d.beat[1] || lore.seenKey !== key && lp <= 0.86);
      if (guided && guided.enabled && lp >= d.beat[0] && lp <= 0.70) want = true;
      if (lp >= 0.93 || finalExit) want = false;
      if (!finalExit && lore.in && lore.key === key && lp >= d.beat[0] && lp <= 0.86) want = true;
    }
    if (want && (!lore.in || lore.key !== key)) {
      if (lore.leaveUntil && now < lore.leaveUntil) return;
      // never swap the text while the previous scene's card is still visible: let it finish fading first
      if (lore.key !== key && +getComputedStyle(lore.el).opacity > 0.02) { lore.el.classList.add('is-leaving'); return; }
      if (lore.key !== key) fillLore(key);
      lore.defer = (lore.defer + 1) % 12;
      if (lore.defer === 1 && placeLore()) {
        lore.in = true; lore.shownAt = now; lore.seenKey = key; lore.defer = 0;
        lore.el.classList.remove('is-leaving');
        lore.el.classList.add('is-in');
      }
      return;
    }
    if (!lore.in) return;
    // Within its own scene, keep the caption through the readable part and while hovered or focused.
    if (want) { lore.shownAt = now; }
    else if (!lore.hover && !lore.focus && now - lore.shownAt >= DWELL) { hideLore(); return; }
    if (mqMobile.matches && lore.open && Math.abs(window.scrollY - lore.expY) > 90) setOpen(false);
  }
  // smoke cut: drop lingering state instantly under the smoke
  function loreReset() {
    if (!lore.el) return;
    lore.el.classList.add('is-snap'); hideLore(); lore.seenKey = ''; lore.ciSeen = -1;
    void lore.el.offsetWidth; lore.el.classList.remove('is-snap');
  }

  /* Keep the depth readout where it is until a visible lore card has finished fading.
     This also covers fast scrolls that reach the finale before the fade completes. */
  function loreVisible() {
    if (!lore.el) return false;
    var c = getComputedStyle(lore.el);
    return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.001;
  }
  var finaleWas = false;
  function syncFinaleRail() {
    var fin = stage.classList.contains('in-finale');
    if (!fin) {
      if (stage.classList.contains('v2-rail-hold')) stage.classList.remove('v2-rail-hold');
    } else {
      if (!finaleWas && !mqMobile.matches && loreVisible()) stage.classList.add('v2-rail-hold');
      if (stage.classList.contains('v2-rail-hold') && !loreVisible()) stage.classList.remove('v2-rail-hold');
    }
    finaleWas = fin;
  }

  /* ------------------------------------------------------------------ *
   * Main loop
   * ------------------------------------------------------------------ */
  var lastT = 0, booted = false;
  function tick(time) {
    if (!booted) return;
    if (!dockRO.done) ensureDockObserver();
    var now = performance.now();
    var dt = lastT ? Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)) : 1 / 60;
    lastT = now;
    var p = T.progress(); if (p == null) p = 0;
    tickType(p);
    syncFinaleRail();
    tickGauge(p, dt);
    tickLore(p);
  }
  // finale reel: the last card fades at the edge only until the track is scrolled to its end
  function bindReel() {
    var tr = $('.finale .reel__track'); if (!tr) return;
    var upd = function () { var end = tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4; tr.classList.toggle('is-end', end); tr.classList.toggle('is-start', tr.scrollLeft < 4); };
    tr.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    if (window.MutationObserver) new MutationObserver(upd).observe(tr, { childList: true });
    upd();
  }
  /* ---- no-overlap fit (desktop): a scene's intro text sheds pieces when the window is too short for the trial panel ---- */
  var FIT_SEL = '.kicker, .title, .verdict, .caption, .verdict__line, .preview, .record, .cta-row';
  function sceneClash(ch) {
    var parts = [], others = [], i, j;
    $$(FIT_SEL, ch).forEach(function (e) { if (e.closest('.trial') || e.closest('.v2-lore')) return; var r = layoutRect(e); if (r) parts.push(r); });
    $$('.trial, .drop.is-on', ch).forEach(function (e) { if (e.parentElement && e.parentElement.closest('.trial')) return; var r = layoutRect(e); if (r) others.push(r); });
    ['.tracker', '.skip', '.ism-seal-fab'].forEach(function (s) { var e = $(s), r = e && e.getBoundingClientRect(); if (r && r.width > 2 && getComputedStyle(e).display !== 'none') others.push(r); });
    for (i = 0; i < parts.length; i++) for (j = 0; j < others.length; j++) {
      var a = parts[i], b = others[j];
      if (a.left < b.right + 2 && a.right > b.left - 2 && a.top < b.bottom + 6 && a.bottom > b.top - 6) return true;
    }
    return false;
  }
  var FIT_TIERS = ['fit-cap', 'fit-sm', 'fit-pre'];
  function fitScenes() {
    var mob = mqMobile.matches;
    SC.forEach(function (sc) {
      var ch = sc.ch, i = 0;
      FIT_TIERS.forEach(function (c) { ch.classList.remove(c); });
      if (mob) return;
      while (i < FIT_TIERS.length && sceneClash(ch)) ch.classList.add(FIT_TIERS[i++]);
    });
  }
  /* ---- dock row: the tracker gets only the room left of the Grimoire button / Skip; it sheds labels, then dots ---- */
  function fitDock() {
    var tr = $('.tracker'); if (!tr) return;
    tr.classList.remove('is-mini', 'is-micro'); tr.style.maxWidth = '';
    if (mqMobile.matches) return;
    var left = Infinity;
    ['.ism-seal-fab', '.skip'].forEach(function (s) { var e = $(s); if (!e || getComputedStyle(e).display === 'none') return; var r = e.getBoundingClientRect(); if (r.width > 2) left = Math.min(left, r.left); });
    if (left === Infinity) return;
    var tl = tr.getBoundingClientRect().left, room = Math.max(120, left - 14 - tl);
    tr.style.maxWidth = Math.floor(room) + 'px';
    if (tr.scrollWidth > room + 1) tr.classList.add('is-mini');
    if (tr.scrollWidth > room + 1) tr.classList.add('is-micro');
  }
  // The Grimoire button is created by grimoire.js after this file; observe it once it exists and refit when its label changes width.
  var dockRO = { done: false, ro: null, n: 0, raf: 0 };
  function ensureDockObserver() {
    if (!window.ResizeObserver) { dockRO.done = true; return; }
    if (++dockRO.n % 20 !== 1) return;
    var fab = $('.ism-seal-fab'), sk = $('.skip'); if (!fab) { if (dockRO.n > 1200) dockRO.done = true; return; }
    dockRO.ro = new ResizeObserver(function () { if (!dockRO.raf) dockRO.raf = requestAnimationFrame(function () { dockRO.raf = 0; fitDock(); fitScenes(); placeCache = {}; }); });
    dockRO.ro.observe(fab); if (sk) dockRO.ro.observe(sk);
    dockRO.done = true; fitDock();
  }
  function onResize() {
    fitDock(); fitScenes();
    sizeDust();
    G.h = railEl ? railEl.clientHeight : 0; G.y = '';
    SC.forEach(function (sc) { sc.fs = sc.h ? parseFloat(getComputedStyle(sc.h).fontSize) || 60 : 60; sc.kk = ''; });
    pOwner = -1;
    placeCache = {}; sizeLore();
    if (lore.in) { if (!placeLore()) { lore.in = false; lore.el.classList.remove('is-in'); } }
  }

  function boot() {
    if (booted) return;
    T = window.__trials;
    if (!T || !T.CI) { setTimeout(boot, 60); return; }
    B = T.BOUNDS; JUMPS = T.JUMPS; CI = T.CI; KEYS = T.keys;
    stage = $('#stage');
    prepScenes();
    SC.forEach(function (sc) { collectLetters(sc); });
    buildGauge();
    buildLore();
    sizeLore();
    bindReel();
    fitDock(); fitScenes();
    // app.js switches the finale layout; react before the browser paints that change.
    if (window.MutationObserver) new MutationObserver(syncFinaleRail).observe(stage, { attributes: true, attributeFilter: ['class'] });
    if (!RM) ensureDust();
    window.addEventListener('resize', onResize);
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', function () { lore.open = false; if (lore.el) lore.el.classList.remove('is-open'); onResize(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { SC.forEach(function (sc) { sc.dirty = true; }); onResize(); });
    booted = true;
    if (window.gsap && window.gsap.ticker) window.gsap.ticker.add(tick);
    else (function raf() { tick(); requestAnimationFrame(raf); })();
  }

  window.ISMV2 = {
    version: 2, LORE: LORE, ALT: ALT,
    scenes: function () { return SC.map(function (s) { return { key: s.key, ip: s.ip, op: s.op, letters: s.letters.length }; }); },
    letterState: function (key) {
      var sc = SC.filter(function (s) { return s.key === key; })[0]; if (!sc) return null;
      return sc.letters.map(function (L) { var cs = L.el; return { t: cs.style.transform, c: cs.style.clipPath, o: cs.style.opacity }; });
    },
    gauge: function () { return { y: G.yn, yf: G.yf, h: G.h, alt: G.alt, altNum: G.alti, status: G.st, label: G.lab, mp: G.mp }; },
    dust: function () { return { active: dust.active, count: pCount, max: MAXP, canvases: document.querySelectorAll('#v2Dust').length }; },
    lore: function () { return { in: lore.in, key: lore.key, open: lore.open, entry: lore.cur && lore.cur.entry, spot: lore.spot, age: lore.in ? Math.round(performance.now() - lore.shownAt) : 0, hover: lore.hover, focus: lore.focus }; },
    setLoreOpen: function (v) { setOpen(!!v); },
    cutTitle: function (ci, hold) { if (RM) return; if (ci < 0) { CT.ci = -1; return; } CT.ci = ci; CT.hold = !!hold; CT.t = performance.now(); },
    cutReset: function () { loreReset(); var p = T.progress(); G.mp = p == null ? G.mp : p; G.vel = 0; G.y = ''; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
