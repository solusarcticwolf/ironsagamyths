/* =========================================================================
   IRON SAGA MYTHS — data-driven realm openings.   Classic script (no modules) — works from file://.

   A realm's config (realms-data.js) names its opening:  opening: 'lightning' | 'ink' | 'roots' | later 'sand'.
   app.js calls ISM_OPENINGS.play({...}) when a realm is entered (gate click, "Continue to <Realm>", Realm Switcher);
   new openings plug in with ISM_OPENINGS.register(name, handler) — app.js does not change.

   window.ISM_OPENINGS = {
     register(name, handler)   handler(run) -> { dur, build(tl), draw(t, dt), dispose() }   (see `run` below)
     has(name)                 is an opening registered under that name
     play(opts)                start an opening, returns true when it took over (false: caller keeps its own transition)
     skip()                    jump to the end frame (click / tap / Esc / Enter do this while an opening plays)
     active()                  true while an opening is on screen (also while it holds its end frame for loading)
     state()                   { active, realm, type, progress, fps, frames, renderer, skipped, reducedMotion }
   }

   play(opts):  realm, type, scene (the #scene canvas: the DEPARTING picture is captured from it), host + after (where the overlay
   goes: right above #scene, below the colour grade), audio, landing { urls:[frame, frame+1?], fa, scale, focal } (the EXACT
   frame #scene shows on arrival), impact {x,y} (CSS px), compact, reduced,
   awaitReady(cb) (called at the end frame; cb when the realm's files are in — the end frame holds meanwhile),
   onImpact(), onReveal(), onLand(done, info) (hand-off: the caller opens the journey under the overlay, then done() clears it),
   onEnd().

   Renderers: Three.js r128 (WebGL, textured 3D shards / GLSL ShaderMaterial halves) when THREE + WebGL exist and the texture
   upload works; otherwise — also under file:// where texImage2D throws SecurityError — a 2D-canvas version of each opening
   (same geometry and timing: affine-mapped 3D-projected shards / clipped ragged-edge halves).
   ========================================================================= */
(function () {
  'use strict';
  var W = window, D = document;
  var reg = {}, cur = null;
  var info = { active: false, realm: null, type: null, progress: 0, fps: 0, frames: 0, renderer: 'none', skipped: false, reducedMotion: false };

  /* ------------------------------------------------------------ math */
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var range = function (v, a, b) { return clamp((v - a) / (b - a), 0, 1); };
  var smooth = function (x) { return x * x * (3 - 2 * x); };
  var easeOut3 = function (x) { return 1 - Math.pow(1 - x, 3); };
  var TAU = Math.PI * 2;
  function rngFor(seed) {            // mulberry32
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash2(x, y, s) { var n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); }
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function fbm(x, y, s, oct) { var sum = 0, a = 0.5; for (var i = 0; i < oct; i++) { sum += a * vnoise(x, y, s); x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return sum; }
  function mkCanvas(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* ------------------------------------------------------------ registry / public API */
  function register(name, handler) { if (name && typeof handler === 'function') reg[name] = handler; }
  function has(name) { return !!(name && reg[name]); }
  function active() { return !!cur; }
  function state() {
    return { active: !!cur, realm: info.realm, type: info.type, progress: +info.progress.toFixed(3), fps: Math.round(info.fps), frames: info.frames,
      renderer: info.renderer, skipped: info.skipped, reducedMotion: info.reducedMotion, note: info.note || '', drawMs: +(info.drawMs || 0).toFixed(2), detail: info.detail || {} };
  }
  function skip() {
    var r = cur;
    if (!r || r.over) return;
    if (r.tl && r.tl.progress() < 1) { r.skipped = true; info.skipped = true; r.tl.progress(1); }
    else { r.skipped = true; info.skipped = true; }
  }

  /* ------------------------------------------------------------ play */
  function play(o) {
    if (cur || !o || !o.scene || !o.host || !W.gsap) return false;
    var reduced = o.reduced != null ? !!o.reduced : !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    try { if (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) reduced = true; } catch (e) {}
    var handler = reduced ? reg.__fade : reg[o.type];
    if (!handler) return false;
    var run;
    try { run = startRun(o, handler, reduced); } catch (err) {
      try { console.warn('[ISM_OPENINGS] could not start:', err && err.message); } catch (e) {}
      if (cur) cleanup(cur);
      cur = null; info.active = false;
      return false;
    }
    return !!run;
  }

  function startRun(o, handler, reduced) {
    var sc = o.scene, host = o.host;
    var run = { o: o, over: false, skipped: false, reduced: reduced, impacted: false, revealed: false, landVersion: 0, landReady: false, landInfo: null, gl: null, glTried: false };
    run.mobile = !!o.compact || (W.matchMedia && W.matchMedia('(pointer: coarse)').matches) || Math.min(W.innerWidth, W.innerHeight) < 600;
    // overlay size = #scene's own pixel size (so the end frame is 1:1 with it); capped on phones
    var area = Math.max(1, sc.width * sc.height), cap = run.mobile ? 1.3e6 : 3.7e6, k = Math.min(1, Math.sqrt(cap / area));
    run.W = Math.max(2, Math.round(sc.width * k)); run.H = Math.max(2, Math.round(sc.height * k));
    var Wd = run.W, Hd = run.H;

    // ---- overlay DOM
    var ovl = D.createElement('div'); ovl.className = 'ism-open'; ovl.setAttribute('aria-hidden', 'true');
    var c2 = mkCanvas(Wd, Hd); c2.className = 'ism-open__c';
    var fxc = mkCanvas(Wd, Hd); fxc.className = 'ism-open__fx';
    ovl.appendChild(c2); ovl.appendChild(fxc);
    if (o.after && o.after.parentNode === host) host.insertBefore(ovl, o.after.nextSibling); else host.appendChild(ovl);
    run.ovl = ovl; run.c2 = c2.getContext('2d'); run.fxc = fxc; run.fx = fxc.getContext('2d'); run.c2el = c2;
    var rect = ovl.getBoundingClientRect();
    run.rect = rect;
    run.kx = Wd / Math.max(1, rect.width); run.ky = Hd / Math.max(1, rect.height);
    var imp = o.impact || { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    run.impactPt = { x: clamp((imp.x - rect.left) * run.kx, Wd * 0.04, Wd * 0.96), y: clamp((imp.y - rect.top) * run.ky, Hd * 0.04, Hd * 0.96) };

    // ---- the departing picture: the exact live #scene pixels
    var dep = mkCanvas(Wd, Hd), dctx = dep.getContext('2d');
    dctx.fillStyle = '#050507'; dctx.fillRect(0, 0, Wd, Hd);
    try { dctx.drawImage(sc, 0, 0, Wd, Hd); } catch (e) {}
    run.dep = dep;
    run.c2.drawImage(dep, 0, 0);

    // ---- the landing picture: the exact frame #scene shows on arrival (same cover / scale / focal maths as app.js drawChapter)
    var land = mkCanvas(Wd, Hd), lctx = land.getContext('2d');
    lctx.fillStyle = '#07080c'; lctx.fillRect(0, 0, Wd, Hd);
    run.land = land;
    var L = o.landing || { urls: [], fa: 0, scale: 1, focal: 0.5 }, imgs = [], left = L.urls.length, landWait = [];
    function bakeLanding() {
      var base = imgs[0];
      if (base && base.naturalWidth) {
        var iw = base.naturalWidth, ih = base.naturalHeight;
        // the SAME crop maths as app.js scenePlan (ISM_FOCAL.plan): portrait subject framing, else legacy cover + focal
        var FOC = window.ISM_FOCAL, lb = L.box, bx = lb && FOC ? { x0: lb[0], y0: lb[1], x1: lb[2], y1: lb[3], cx: lb[4], cy: lb[5] } : null;
        var PL = FOC ? FOC.plan(bx, iw, ih, Wd, Hd, { scale: L.scale || 1, focal: L.focal == null ? 0.5 : L.focal, band: L.band || null, pad: L.pad, off: !!L.off })
          : { fit: false, s: Math.max(Wd / iw, Hd / ih) * (L.scale || 1) };
        if (!FOC) { PL.dw = iw * PL.s; PL.dh = ih * PL.s; PL.x = (Wd - PL.dw) * (L.focal == null ? 0.5 : L.focal); PL.y = (Hd - PL.dh) * 0.5; }
        var s = PL.s, dw = PL.dw, dh = PL.dh, x = PL.x, y = PL.y;
        lctx.imageSmoothingEnabled = true; lctx.imageSmoothingQuality = s < 1 ? 'low' : 'high';
        var b2 = imgs[1];
        var B2 = L.fa > 0.002 && b2 && b2.naturalWidth ? b2 : null;
        if (FOC) { if (!run.landComp) run.landComp = FOC.composer(); run.landComp.draw(lctx, base, B2, L.fa, PL, Wd, Hd); }
        else { lctx.drawImage(base, x, y, dw, dh); if (B2) { lctx.globalAlpha = L.fa; lctx.drawImage(B2, x, y, dw, dh); lctx.globalAlpha = 1; } }
        run.landInfo = { w: iw, h: ih, img: base };
        run.landReady = true;
      }
      run.landVersion++;
      landWait.splice(0).forEach(function (f) { f(); });
    }
    if (!left) bakeLanding();
    L.urls.forEach(function (u, i) {
      var im = new Image(); imgs[i] = im; im.decoding = 'async';
      im.onload = im.onerror = function () { if (--left === 0 && !run.over) bakeLanding(); };
      im.src = u;
    });

    // ---- helpers for handlers
    run.sfx = function (name) { if (run.skipped || run.over) return; try { if (o.audio && o.audio[name]) o.audio[name](); } catch (e) {} };
    run.impact = function () {
      if (run.impacted) return; run.impacted = true;
      D.body.classList.add('ism-opening');
      try { if (o.onImpact) o.onImpact(); } catch (e) {}
    };
    run.reveal = function () { if (run.revealed) return; run.revealed = true; try { if (o.onReveal) o.onReveal(); } catch (e) {} };
    run.shake = function (x, y) {
      if (!x && !y) { if (run.shaking) { ovl.style.transform = ''; run.shaking = false; } return; }
      run.shaking = true; ovl.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(1.014)';
    };
    run.acquireGL = function () { return acquireGL(run); };
    run.dropGL = function () { dropGL(run); };

    // ---- skip hint + input
    var hint = D.createElement('p'); hint.className = 'ism-open-skip'; hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = run.mobile ? 'Tap to skip' : 'Click or press <b>Esc</b> to skip';
    try {   // the opening belongs to the realm being entered: the top bar must not keep saying the host page's realm
      var rn = String(o.realm || o.id || info.realm || ''), cl = D.querySelector('.ism-realmsw__cur');
      if (cl && rn) { rn = rn.charAt(0).toUpperCase() + rn.slice(1); cl.textContent = rn; var sb = D.querySelector('.ism-realmsw__btn'); if (sb) sb.setAttribute('aria-label', 'Switch realm — current: ' + rn); }
    } catch (e) {}
    D.body.appendChild(hint); run.hint = hint;
    run.hintT = setTimeout(function () { hint.classList.add('is-on'); }, reduced ? 120 : 650);
    run.t0 = performance.now();
    run.onKey = function (e) {
      if (e.key === 'Escape' || e.key === 'Esc' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); skip(); }
    };
    run.onClick = function (e) {
      if (e.timeStamp && e.timeStamp <= run.t0) return;        // the very click that started the opening
      e.preventDefault(); e.stopImmediatePropagation(); skip();
    };
    W.addEventListener('keydown', run.onKey, true);
    D.addEventListener('click', run.onClick, true);

    cur = run;
    info.active = true; info.realm = o.realm || null; info.type = reduced ? 'crossfade' : o.type; info.progress = 0; info.fps = 0; info.frames = 0;
    info.skipped = false; info.reducedMotion = reduced; info.renderer = 'canvas2d'; info.note = ''; info.drawMs = 0; info.detail = {};

    // ---- the handler builds the timeline
    run.S = { t: 0 };
    run.h = handler(run);
    run.tl = W.gsap.timeline({ paused: true, onUpdate: function () { tick(run); }, onComplete: function () { ended(run); } });
    run.tl.to(run.S, { t: run.h.dur, duration: run.h.dur, ease: 'none' }, 0);
    if (run.h.build) run.h.build(run.tl);
    tick(run);                                    // first frame = the departing picture, untouched
    var started = false;
    function go() { if (started || run.over || run.skipped || run.tl.progress() >= 1) return; started = true; run.last = performance.now(); run.tl.play(); }
    // the landing picture must exist before the first crack opens; never wait more than a beat for it
    if (run.landVersion) go(); else { landWait.push(go); setTimeout(go, 260); }
    return run;
  }

  function tick(run) {
    if (run.over) return;
    var now = performance.now(), dt = run.last ? now - run.last : 16;
    run.last = now;
    if (dt > 0 && dt < 400) info.fps = info.fps ? info.fps * 0.9 + (1000 / dt) * 0.1 : 1000 / dt;
    info.frames++;
    info.progress = run.tl.progress();
    var t = run.S.t, d0 = performance.now();
    try { run.h.draw(t, run.fixedDt || clamp(dt / 1000, 0, 0.05)); }
    catch (err) {
      if (run.gl) {                               // WebGL path failed mid-flight (e.g. tainted texture): carry on in 2D
        try { console.warn('[ISM_OPENINGS] WebGL path failed, using 2D canvas:', err && err.message); } catch (e) {}
        run.dropGL(); info.note = 'webgl-failed: ' + (err && err.name || 'error');
        try { run.h.draw(t, 0.016); } catch (e2) {}
      } else { try { console.warn('[ISM_OPENINGS] draw failed:', err && err.message); } catch (e) {} }
    }
    var dm = performance.now() - d0; info.drawMs = info.drawMs ? info.drawMs * 0.9 + dm * 0.1 : dm;
  }

  function ended(run) {
    if (run.over) return;
    run.impact(); run.reveal();
    try { run.h.draw(run.h.dur, 0); } catch (e) {}
    // the end frame: plain landing picture, 1:1 (no GL, no fx) — held until the realm's files are in
    run.shake(0, 0);
    run.c2el.style.visibility = '';
    try { run.c2.setTransform(1, 0, 0, 1, 0, 0); run.c2.globalAlpha = 1; run.c2.globalCompositeOperation = 'source-over'; run.c2.drawImage(run.land, 0, 0); } catch (e) {}
    run.ovl.classList.add('is-flat');
    if (run.hint) run.hint.classList.remove('is-on');
    info.progress = 1;
    var go = function () {
      var o = run.o, called = false;
      if (o.onLand) {
        try { o.onLand(function () { if (called) return; called = true; finish(run); }, run.landInfo); }
        catch (e) { finish(run); }
      } else finish(run);
    };
    if (run.o.awaitReady) { try { run.o.awaitReady(go); } catch (e) { go(); } } else go();
  }

  function finish(run) {
    if (run.over) return;
    cleanup(run);
    try { if (run.o.onEnd) run.o.onEnd(); } catch (e) {}
  }
  function cleanup(run) {
    run.over = true;
    clearTimeout(run.hintT);
    try { if (run.tl) run.tl.kill(); } catch (e) {}
    try { if (run.h && run.h.dispose) run.h.dispose(); } catch (e) {}
    dropGL(run);
    W.removeEventListener('keydown', run.onKey, true);
    D.removeEventListener('click', run.onClick, true);
    if (run.ovl && run.ovl.parentNode) run.ovl.parentNode.removeChild(run.ovl);
    if (run.hint && run.hint.parentNode) run.hint.parentNode.removeChild(run.hint);
    if (D.body.classList.contains('ism-opening') && !run.navigating) { D.body.classList.add('ism-fogfade'); setTimeout(function () { D.body.classList.remove('ism-fogfade'); }, 1300); }
    D.body.classList.remove('ism-opening');
    if (cur === run) cur = null;
    info.active = false;
  }

  /* ------------------------------------------------------------ WebGL (Three.js r128) */
  function acquireGL(run) {
    if (run.glTried) return run.gl;
    run.glTried = true;
    var why = '';
    try {
      if (!W.THREE) why = 'three.js unavailable';
      else {
        // 1) is WebGL there at all, and may this page's pictures be uploaded as textures?  (file:// → SecurityError)
        var pc = D.createElement('canvas'), g = pc.getContext('webgl2') || pc.getContext('webgl');
        if (!g) why = 'WebGL unavailable';
        else {
          try {
            var tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx);
            g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, run.dep);
            g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, run.land);
            g.deleteTexture(tx);
          } catch (e) { why = 'texImage2D ' + (e && e.name || 'error'); }
          try { var lc = g.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); } catch (e) {}
        }
      }
      if (!why) {
        var canvas = D.createElement('canvas'); canvas.width = run.W; canvas.height = run.H; canvas.className = 'ism-open__gl';
        var renderer = new W.THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
        renderer.setPixelRatio(1); renderer.setSize(run.W, run.H, false); renderer.setClearColor(0x050507, 1);
        canvas.style.visibility = 'hidden';
        run.ovl.insertBefore(canvas, run.fxc);
        run.gl = { THREE: W.THREE, renderer: renderer, canvas: canvas, disposables: [] };
        info.renderer = 'three-r' + (W.THREE.REVISION || '?') + '-webgl';
      }
    } catch (err) { why = 'init ' + (err && err.message || 'error'); run.gl = null; }
    if (!run.gl) { info.renderer = 'canvas2d'; info.note = why; run.whyNoGL = why; }
    return run.gl;
  }
  function dropGL(run) {
    var g = run.gl; if (!g) return;
    run.gl = null;
    try { g.disposables.forEach(function (d) { try { d.dispose(); } catch (e) {} }); g.renderer.dispose(); if (g.renderer.forceContextLoss) g.renderer.forceContextLoss(); } catch (e) {}
    try { if (g.canvas.parentNode) g.canvas.parentNode.removeChild(g.canvas); } catch (e) {}
    info.renderer = 'canvas2d';
    if (run.c2el) run.c2el.style.visibility = '';
  }
  function canvasTex(g, canvas) {
    var T = g.THREE, t = new T.CanvasTexture(canvas);
    t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    g.disposables.push(t); return t;
  }

  /* ============================================================ shared 2D effects helpers */
  function polyPath(ctx, xs, ys, n) { ctx.moveTo(xs[0], ys[0]); for (var i = 1; i < n; i++) ctx.lineTo(xs[i], ys[i]); ctx.closePath(); }

  // affine-map triangle src→dst of `img` (2D fallback for textured 3D shards)
  function drawTexPoly(ctx, img, sx, sy, dx, dy, n) {
    var i0 = 0, i1 = Math.max(1, Math.floor(n / 3)), i2 = Math.max(2, Math.floor(n * 2 / 3));
    var s0x = sx[i0], s0y = sy[i0], s1x = sx[i1], s1y = sy[i1], s2x = sx[i2], s2y = sy[i2];
    var det = (s1x - s0x) * (s2y - s0y) - (s2x - s0x) * (s1y - s0y);
    if (Math.abs(det) < 1e-3) return;
    var d0x = dx[i0], d0y = dy[i0], d1x = dx[i1], d1y = dy[i1], d2x = dx[i2], d2y = dy[i2];
    var a = ((d1x - d0x) * (s2y - s0y) - (d2x - d0x) * (s1y - s0y)) / det;
    var c = ((d2x - d0x) * (s1x - s0x) - (d1x - d0x) * (s2x - s0x)) / det;
    var b = ((d1y - d0y) * (s2y - s0y) - (d2y - d0y) * (s1y - s0y)) / det;
    var d = ((d2y - d0y) * (s1x - s0x) - (d1y - d0y) * (s2x - s0x)) / det;
    ctx.save();
    ctx.beginPath(); polyPath(ctx, dx, dy, n); ctx.clip();
    ctx.setTransform(a, b, c, d, d0x - a * s0x - c * s0y, d0y - b * s0x - d * s0y);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  /* ============================================================ GREEK — Lightning Split */
  // Voronoi cells (half-plane clipping) of seeds packed around the strike point — a spiderweb of radial cracks
  function clipHP(poly, nx, ny, c) {
    var out = [], n = poly.length, i;
    for (i = 0; i < n; i++) {
      var p = poly[i], q = poly[(i + 1) % n], dp = nx * p[0] + ny * p[1] - c, dq = nx * q[0] + ny * q[1] - c;
      if (dp <= 0) out.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { var t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
    return out;
  }
  function buildShards(Wd, Hd, ix, iy, N, rng) {
    var seeds = [[ix, iy]], Rmax = Math.max(Math.hypot(ix, iy), Math.hypot(Wd - ix, iy), Math.hypot(ix, Hd - iy), Math.hypot(Wd - ix, Hd - iy));
    var ga = 2.399963, minD = Math.min(Wd, Hd) * (N > 40 ? 0.04 : 0.06), tries = 0, i = 0;
    // seeds spiral out from the strike point (dense near it, sparse at the edges); only seeds inside the picture count, so N seeds = N shards
    while (seeds.length < N && tries++ < N * 60) {
      i++;
      var r = Rmax * Math.pow(rng(), 0.7) * 1.05, ang = i * ga + (rng() - 0.5) * 0.5, sx = ix + Math.cos(ang) * r, sy = iy + Math.sin(ang) * r;
      if (sx < Wd * 0.004 || sx > Wd * 0.996 || sy < Hd * 0.004 || sy > Hd * 0.996) continue;
      var near = false; for (var k0 = 0; k0 < seeds.length; k0++) if (Math.hypot(seeds[k0][0] - sx, seeds[k0][1] - sy) < minD * (r < Rmax * 0.25 ? 0.5 : 1)) { near = true; break; }
      if (!near) seeds.push([sx, sy]);
    }
    var q = function (v) { return Math.round(v * 20) / 20; };
    var onB = function (p) { return (p[0] <= 0.01 ? 1 : 0) | (p[0] >= Wd - 0.01 ? 2 : 0) | (p[1] <= 0.01 ? 4 : 0) | (p[1] >= Hd - 0.01 ? 8 : 0); };
    var cells = seeds.map(function (s, a) {
      var poly = [[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]];
      for (var b = 0; b < seeds.length && poly.length > 2; b++) {
        if (b === a) continue;
        var nx = seeds[b][0] - s[0], ny = seeds[b][1] - s[1];
        poly = clipHP(poly, nx, ny, nx * (s[0] + seeds[b][0]) / 2 + ny * (s[1] + seeds[b][1]) / 2);
      }
      return poly.map(function (p) { return [q(p[0]), q(p[1])]; });
    }).filter(function (p) { return p.length >= 3; });
    // jag every inner edge identically on both sides (displacement keyed by the edge's endpoints)
    var shards = cells.map(function (poly) {
      var out = [], n = poly.length;
      for (var k = 0; k < n; k++) {
        var A = poly[k], B = poly[(k + 1) % n];
        out.push(A);
        if (onB(A) & onB(B)) continue;                              // the image border stays straight
        var fwd = A[0] < B[0] || (A[0] === B[0] && A[1] < B[1]), P = fwd ? A : B, Q = fwd ? B : A;
        var len = Math.hypot(Q[0] - P[0], Q[1] - P[1]); if (len < 26) continue;
        var nseg = len > 150 ? 3 : 2, h = hash2(P[0] * 0.37 + Q[1] * 0.11, P[1] * 0.53 + Q[0] * 0.07, 3.1), pts = [];
        for (var m = 1; m < nseg; m++) {
          var f = m / nseg, off = (hash2(P[0] + m * 13.3, P[1] - m * 7.7, h * 9) - 0.5) * len * 0.16;
          pts.push([P[0] + (Q[0] - P[0]) * f + (-(Q[1] - P[1]) / len) * off, P[1] + (Q[1] - P[1]) * f + ((Q[0] - P[0]) / len) * off]);
        }
        if (!fwd) pts.reverse();
        for (var z = 0; z < pts.length; z++) out.push(pts[z]);
      }
      return out;
    });
    return { shards: shards, Rmax: Rmax };
  }

  function genBolt(rng, x0, y0, x1, y1, Hd, mob) {
    function jag(ax, ay, bx, by, levels, k) {
      var pts = [[ax, ay], [bx, by]];
      for (var l = 0; l < levels; l++) {
        var out = [pts[0]];
        for (var i = 0; i < pts.length - 1; i++) {
          var p = pts[i], q = pts[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1, off = (rng() - 0.5) * k * len;
          out.push([(p[0] + q[0]) / 2 - dy / len * off, (p[1] + q[1]) / 2 + dx / len * off]); out.push(q);
        }
        pts = out;
      }
      return pts;
    }
    var main = jag(x0, y0, x1, y1, 6, 0.5), br = [], nb = mob ? 5 : 9, i;
    for (i = 0; i < nb; i++) {
      var idx = 5 + Math.floor(rng() * (main.length - 12)), s = main[idx], sign = rng() < 0.5 ? -1 : 1;
      var a = Math.atan2(y1 - y0, x1 - x0) + sign * (0.3 + rng() * 0.75), L = (0.08 + rng() * 0.3) * Hd;
      var pts = jag(s[0], s[1], s[0] + Math.cos(a) * L, s[1] + Math.sin(a) * L, 5, 0.55);
      br.push({ i0: idx, pts: pts, w: 0.55 });
      if (!mob || i % 2 === 0) {
        var j = 3 + Math.floor(rng() * (pts.length - 6)), s2 = pts[j], a2 = a + (rng() - 0.5) * 1.4, L2 = L * (0.25 + rng() * 0.3);
        br.push({ i0: idx, pts: jag(s2[0], s2[1], s2[0] + Math.cos(a2) * L2, s2[1] + Math.sin(a2) * L2, 4, 0.55), w: 0.3 });
      }
    }
    for (i = 0; i < (mob ? 4 : 8); i++) {         // the strike skitters over the gate surface
      var ga = rng() * TAU, GL = (0.05 + rng() * 0.12) * Hd;
      br.push({ i0: main.length - 1, pts: jag(x1, y1, x1 + Math.cos(ga) * GL, y1 + Math.sin(ga) * GL * 0.7, 4, 0.6), w: 0.5 });
    }
    return { main: main, br: br };
  }

  var SHARD_VS = 'attribute vec3 aNorm; attribute float aRim; varying vec2 vUv; varying float vRim; varying vec3 vN; varying vec3 vVP;\n' +
    'void main(){ vUv = uv; vRim = aRim; vN = aNorm; vec4 mv = modelViewMatrix * vec4(position, 1.0); vVP = mv.xyz; gl_Position = projectionMatrix * mv; }';
  var SHARD_FS = 'uniform sampler2D uMap; uniform float uTime; uniform float uGlow;\n' +
    'varying vec2 vUv; varying float vRim; varying vec3 vN; varying vec3 vVP;\n' +
    'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
    'void main(){\n' +
    '  vec3 col = texture2D(uMap, vUv).rgb;\n' +
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));\n' +
    '  col = mix(col, vec3(lum) * vec3(0.80, 0.92, 1.06), 0.16);\n' +                                   // cold glass / obsidian cast
    '  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;\n' +
    '  vec2 cell = floor(vUv * 170.0); N = normalize(N + vec3(h21(cell) - 0.5, h21(cell + 7.3) - 0.5, 0.0) * 0.07);\n' +
    '  vec3 V = vec3(0.0, 0.0, 1.0);\n' +
    '  vec3 L1 = normalize(vec3(-0.45, 0.55, 0.70)), L2 = normalize(vec3(0.62, -0.25, 0.75));\n' +
    '  float s1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 46.0), s2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 70.0);\n' +
    '  float glint = (s1 * 0.9 + s2 * 0.7) * (0.75 + 0.25 * sin(uTime * 9.0 + vUv.x * 40.0));\n' +
    '  float rim = pow(vRim, 5.5), core = pow(vRim, 16.0);\n' +
    '  vec3 edge = vec3(0.30, 0.78, 1.0) * rim * 0.95 * uGlow + vec3(0.9, 0.98, 1.0) * core * 0.9 * uGlow;\n' +
    '  if (!gl_FrontFacing) col = col * 0.32 + vec3(0.02, 0.06, 0.10);\n' +
    '  gl_FragColor = vec4(col + vec3(0.85, 0.95, 1.0) * glint + edge, 1.0);\n' +
    '}';

  reg.lightning = function (run) {
    var Wd = run.W, Hd = run.H, mob = run.mobile, rng = rngFor(0x5eed17), o = run.o, audioCalls = 0;
    var ix = run.impactPt.x, iy = run.impactPt.y, cx = Wd / 2, cy = Hd / 2, unit = clamp(Wd / 1920, 0.5, 1.4);
    var FOV = 50, FL = (Hd / 2) / Math.tan(FOV * Math.PI / 360);        // focal length in px: the z=0 plane maps 1:1 onto the screen
    var DUR = 2.45, T_CRACK = 0.32, T_DIVE = 0.72;
    var built = buildShards(Wd, Hd, ix, iy, mob ? 26 : 60, rng), Rmax = built.Rmax;
    var c2 = run.c2, fx = run.fx, dep = run.dep, land = run.land;
    info.detail = { shards: built.shards.length, mobile: mob, sparksMax: mob ? 60 : 150 };
    var Sx = { push: 1, zoom: 1.18, flash: 0, dark: 0, glow: 0 };

    // ---- per shard data
    var shards = built.shards.map(function (poly, si) {
      var n = poly.length, cxx = 0, cyy = 0, a2 = 0, k;
      for (k = 0; k < n; k++) { var p = poly[k], q = poly[(k + 1) % n], cr = p[0] * q[1] - q[0] * p[1]; a2 += cr; cxx += (p[0] + q[0]) * cr; cyy += (p[1] + q[1]) * cr; }
      if (Math.abs(a2) < 1e-3) { cxx = poly[0][0]; cyy = poly[0][1]; } else { cxx /= 3 * a2; cyy /= 3 * a2; }
      var dx = cxx - ix, dy = cyy - iy, d = Math.hypot(dx, dy) || 1, dirx = dx / d, diry = dy / d;
      if (d < 3) { var ra = rng() * TAU; dirx = Math.cos(ra); diry = Math.sin(ra); }
      // distance along dir to leave the screen
      var tx = dirx > 0 ? (Wd - cxx) / dirx : dirx < 0 ? -cxx / dirx : 1e9, ty = diry > 0 ? (Hd - cyy) / diry : diry < 0 ? -cyy / diry : 1e9;
      var rad = 0; for (k = 0; k < n; k++) rad = Math.max(rad, Math.hypot(poly[k][0] - cxx, poly[k][1] - cyy));
      var near = 1 - Math.min(1, d / Rmax);
      return {
        n: n, cx: cxx, cy: cyy, rad: rad, dirx: dirx, diry: diry, d: d,
        lx: poly.map(function (p) { return p[0] - cxx; }), ly: poly.map(function (p) { return p[1] - cyy; }), ox: poly.map(function (p) { return p[0]; }), oy: poly.map(function (p) { return p[1]; }),
        ts: 0.58 + 0.12 * smooth(Math.min(1, d / Rmax)) + rng() * 0.05, te: 1.92 + rng() * 0.3,
        out: (Math.min(tx, ty) + rad) * (1.15 + rng() * 0.4), zmax: FL * (0.16 + 0.95 * near * near + 0.5 * rng()) * (rng() < 0.12 ? 0.35 : 1.0),
        w: [(rng() - 0.5) * 11, (rng() - 0.5) * 11, (rng() - 0.5) * 7], gap: 2 + rng() * 5, ph: rng() * 100,
        sx: new Float32Array(n), sy: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), z: 0, vis: true, nx: 0, ny: 0, nz: 1, speed: 0, cpx: 0, cpy: 0, csx: 0, csy: 0,
        ea: new Float32Array(n), off: 0
      };
    });
    shards.forEach(function (sh) {
      for (var k = 0; k < sh.n; k++) {
        var mx = (sh.ox[k] + sh.ox[(k + 1) % sh.n]) / 2, my = (sh.oy[k] + sh.oy[(k + 1) % sh.n]) / 2;
        sh.ea[k] = T_CRACK + 0.02 + 0.30 * Math.pow(Math.hypot(mx - ix, my - iy) / Rmax, 0.85) + (hash2(mx, my, 2) - 0.5) * 0.03;   // the crack front reaches this edge
      }
    });

    // pose every vertex of a shard at time t: writes projected screen coords into (ox,oy), returns world z
    var tmp = { x: new Float32Array(64), y: new Float32Array(64), z: new Float32Array(64), cz: 0 };
    function pose(sh, t, sxA, syA, wd) {
      var u = clamp((t - sh.ts) / (sh.te - sh.ts), 0, 1.25), tm = Math.max(0, t - sh.ts);
      var m = Math.pow(u, 2.2), zt = sh.zmax * Math.pow(u, 2.4);
      var sep = smooth(range(t, 0.34, 0.62)), trem = smooth(range(t, T_CRACK, 0.46)) * (1 - smooth(range(t, 0.52, 0.66)));
      var gap = sh.gap * sep + sh.out * m;
      var jx = Math.sin(t * 61 + sh.ph) * 2.1 * trem, jy = Math.cos(t * 53 + sh.ph * 1.7) * 2.1 * trem;
      var push = Sx.push, ax = ix, ay = iy;
      var px = ax + (sh.cx + sh.dirx * gap + jx - ax) * push, py = ay + (sh.cy + sh.diry * gap + jy - ay) * push;
      var tilt = 0.05 * sep;
      var angX = sh.w[0] * tm * (0.4 + m) + tilt * Math.sin(sh.ph), angY = sh.w[1] * tm * (0.4 + m) + tilt * Math.cos(sh.ph * 1.3), angZ = sh.w[2] * tm * (0.4 + m);
      var cxr = Math.cos(angX), sxr = Math.sin(angX), cyr = Math.cos(angY), syr = Math.sin(angY), czr = Math.cos(angZ), szr = Math.sin(angZ);
      var z0 = zt, behind = FL - z0;
      sh.z = z0;
      if (behind < FL * 0.05) { sh.vis = false; return; }
      var kpers = FL / behind; sh.vis = kpers < 7;
      if (!sh.vis) return;
      for (var k = 0; k < sh.n; k++) {
        var lx = sh.lx[k] * push, ly = sh.ly[k] * push;
        var x1 = lx * czr - ly * szr, y1 = lx * szr + ly * czr;
        var y2 = y1 * cxr, z2 = y1 * sxr;
        var x3 = x1 * cyr + z2 * syr, z3 = -x1 * syr + z2 * cyr;
        var wx = px + x3 - cx, wy = py + y2 - cy, wz = z0 + z3;
        if (wd) { wd.x[k] = wx; wd.y[k] = wy; wd.z[k] = wz; }
        var s = FL / Math.max(FL * 0.03, FL - wz);
        sxA[k] = cx + wx * s; syA[k] = cy + wy * s;
      }
      sh.nx = cxr * syr; sh.ny = -sxr; sh.nz = cxr * cyr;
      var ss = FL / Math.max(FL * 0.03, FL - z0);
      sh.csx = cx + (px - cx) * ss; sh.csy = cy + (py - cy) * ss; sh.ks = ss;
    }

    // ---- WebGL scene (if available)
    var G = run.acquireGL(), gs = null;
    if (G) {
      try {
        var T = G.THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, Wd / Hd, FL * 0.04, FL * 4);
        cam.position.set(0, 0, FL);
        var landTex = canvasTex(G, land), depTex = canvasTex(G, dep);
        var plane = new T.Mesh(new T.PlaneGeometry(Wd, Hd), new T.MeshBasicMaterial({ map: landTex, depthTest: false, depthWrite: false }));
        plane.position.z = 0; plane.renderOrder = 0; G.disposables.push(plane.geometry, plane.material);
        scene.add(plane);
        var nV = 0, nI = 0; shards.forEach(function (sh) { sh.off = nV; nV += sh.n + 1; nI += sh.n * 3; });
        var pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uvs = new Float32Array(nV * 2), rim = new Float32Array(nV), idx = new Uint16Array(nI), ii = 0;
        shards.forEach(function (sh) {
          var o0 = sh.off;
          uvs[o0 * 2] = sh.cx / Wd; uvs[o0 * 2 + 1] = 1 - sh.cy / Hd; rim[o0] = 0;
          for (var k = 0; k < sh.n; k++) {
            uvs[(o0 + 1 + k) * 2] = sh.ox[k] / Wd; uvs[(o0 + 1 + k) * 2 + 1] = 1 - sh.oy[k] / Hd; rim[o0 + 1 + k] = 1;
            idx[ii++] = o0; idx[ii++] = o0 + 1 + (k + 1) % sh.n; idx[ii++] = o0 + 1 + k;   // CCW once y is flipped to GL's y-up
          }
        });
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('aNorm', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
        geo.setAttribute('aRim', new T.BufferAttribute(rim, 1));
        geo.setIndex(new T.BufferAttribute(idx, 1));
        var mat = new T.ShaderMaterial({ uniforms: { uMap: { value: depTex }, uTime: { value: 0 }, uGlow: { value: 0 } }, vertexShader: SHARD_VS, fragmentShader: SHARD_FS, side: T.DoubleSide });
        var mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 1;
        scene.add(mesh);
        G.disposables.push(geo, mat);
        gs = { scene: scene, cam: cam, plane: plane, mesh: mesh, pos: pos, nor: nor, geo: geo, mat: mat, landTex: landTex, ver: run.landVersion };
        G.renderer.render(scene, cam);                      // compile + upload now, not at the moment of impact
      } catch (err) { try { console.warn('[ISM_OPENINGS] WebGL scene failed, using 2D canvas:', err && err.message); } catch (e) {} run.dropGL(); run.note = 'webgl-scene-failed'; info.note = 'webgl-scene-failed: ' + (err && err.message); G = null; gs = null; }
    }

    // ---- lightning, sparks
    var bolts = [0, 1, 2].map(function (i) {
      return genBolt(rngFor(0xb017 + i * 977), ix + (rng() - 0.5) * Wd * 0.10, -Hd * 0.04, ix, iy, Hd, mob);
    });
    var sparks = [], SP_MAX = mob ? 60 : 150, spAcc = 0, arcs = [], lastT = 0, arcFrame = 0;
    var edgeBins = [[], [], [], []];

    function drawBolt(ctx, bolt, head, alpha) {
      var nm = Math.max(2, Math.floor(head * (bolt.main.length - 1)) + 1), m = bolt.main, passes = [[26, 0.10, '70,150,255'], [11, 0.24, '120,200,255'], [4.6, 0.85, '215,240,255'], [1.8, 1, '255,255,255']];
      for (var pi = 0; pi < passes.length; pi++) {
        var ps = passes[pi]; ctx.strokeStyle = 'rgba(' + ps[2] + ',' + (ps[1] * alpha).toFixed(3) + ')'; ctx.lineWidth = ps[0] * unit;
        ctx.beginPath(); ctx.moveTo(m[0][0], m[0][1]); for (var i = 1; i < nm; i++) ctx.lineTo(m[i][0], m[i][1]); ctx.stroke();
        ctx.lineWidth = ps[0] * unit * 0.55; ctx.beginPath();
        for (var b = 0; b < bolt.br.length; b++) {
          var br = bolt.br[b]; if (br.i0 >= nm) continue;
          var pts = br.pts, keep = br.i0 >= m.length - 1 ? range(head, 0.93, 1) : 1; if (keep <= 0) continue;
          var cnt = Math.max(2, Math.floor(pts.length * keep));
          ctx.moveTo(pts[0][0], pts[0][1]); for (var j = 1; j < cnt; j++) ctx.lineTo(pts[j][0], pts[j][1]);
        }
        ctx.stroke();
      }
    }

    function projectAll(t) {
      for (var i = 0; i < shards.length; i++) {
        var sh = shards[i];
        pose(sh, t, sh.sx, sh.sy, gs ? tmp : null);
        if (gs && sh.vis) {
          // write world verts (y up) + normals into the merged geometry
          var o3 = sh.off * 3, cxw = 0, cyw = 0, czw = 0;
          for (var k = 0; k < sh.n; k++) { cxw += tmp.x[k]; cyw += tmp.y[k]; czw += tmp.z[k]; }
          cxw /= sh.n; cyw /= sh.n; czw /= sh.n;
          gs.pos[o3] = cxw; gs.pos[o3 + 1] = -cyw; gs.pos[o3 + 2] = czw;
          for (k = 0; k < sh.n; k++) { gs.pos[o3 + 3 + k * 3] = tmp.x[k]; gs.pos[o3 + 4 + k * 3] = -tmp.y[k]; gs.pos[o3 + 5 + k * 3] = tmp.z[k]; }
          for (k = 0; k <= sh.n; k++) { gs.nor[o3 + k * 3] = sh.nx; gs.nor[o3 + k * 3 + 1] = -sh.ny; gs.nor[o3 + k * 3 + 2] = sh.nz; }
        } else if (gs) {
          var o4 = sh.off * 3; for (k = 0; k <= sh.n; k++) { gs.pos[o4 + k * 3] = 1e6; gs.pos[o4 + k * 3 + 1] = 1e6; gs.pos[o4 + k * 3 + 2] = -1e6; }
        }
      }
    }

    function draw(t, dt) {
      var i, k, sh;
      if (gs && !run.gl) { gs = null; G = null; }          // WebGL was dropped mid-flight: continue on the 2D canvas
      var shakeAmp = (t < 0.30 ? 2.2 * smooth(range(t, 0.2, 0.3)) : 9 * Math.pow(1 - range(t, 0.30, 0.66), 2)) * unit;
      if (t < 0.66 && t > 0.2 && !run.skipped) run.shake((Math.sin(t * 171) + Math.sin(t * 97.3)) * 0.5 * shakeAmp, (Math.cos(t * 149) + Math.sin(t * 83.1)) * 0.5 * shakeAmp); else run.shake(0, 0);
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, Wd, Hd);
      fx.globalCompositeOperation = 'source-over';

      if (t >= T_CRACK) {
        projectAll(t);
        if (gs) {
          if (gs.ver !== run.landVersion) { gs.landTex.needsUpdate = true; gs.ver = run.landVersion; }
          gs.plane.scale.set(Sx.zoom, Sx.zoom, 1);
          gs.geo.attributes.position.needsUpdate = true; gs.geo.attributes.aNorm.needsUpdate = true;
          gs.mat.uniforms.uTime.value = t; gs.mat.uniforms.uGlow.value = Sx.glow;
          if (G.canvas.style.visibility !== 'visible') { G.canvas.style.visibility = 'visible'; run.c2el.style.visibility = 'hidden'; }
          G.renderer.render(gs.scene, gs.cam);
        } else {
          // 2D fallback: landing (zoomed) then the 3D-projected shards, far → near
          c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
          c2.fillStyle = '#05060a'; c2.fillRect(0, 0, Wd, Hd);
          c2.save(); c2.translate(cx, cy); c2.scale(Sx.zoom, Sx.zoom); c2.translate(-cx, -cy); c2.drawImage(land, 0, 0); c2.restore();
          var order = shards.filter(function (s) { return s.vis; }).sort(function (a, b) { return a.z - b.z; });
          for (i = 0; i < order.length; i++) {
            sh = order[i];
            drawTexPoly(c2, dep, sh.ox, sh.oy, sh.sx, sh.sy, sh.n);
            // specular glint + cold cast
            var hx = -0.45 + 0, g = Math.pow(Math.max(0, sh.nx * 0.2 + sh.ny * 0.25 + sh.nz * 0.95), 26) * 0.5;
            var tilt = Math.min(1, Math.abs(sh.nx) + Math.abs(sh.ny));
            c2.save(); c2.beginPath(); polyPath(c2, sh.sx, sh.sy, sh.n); c2.clip();
            c2.fillStyle = 'rgba(150,200,255,' + (0.10 * tilt).toFixed(3) + ')'; c2.fillRect(0, 0, Wd, Hd);
            if (g > 0.01) { c2.globalCompositeOperation = 'lighter'; c2.fillStyle = 'rgba(235,245,255,' + Math.min(0.5, g).toFixed(3) + ')'; c2.fillRect(0, 0, Wd, Hd); }
            c2.restore();
          }
        }
      } else {
        // charge: the camera pushes toward the portal (flat, exact departing frame)
        c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
        c2.fillStyle = '#050507'; c2.fillRect(0, 0, Wd, Hd);
        c2.save(); c2.translate(ix, iy); c2.scale(Sx.push, Sx.push); c2.translate(-ix, -iy); c2.drawImage(dep, 0, 0); c2.restore();
      }

      // ---------------- fx layer
      if (Sx.dark > 0.003) {
        var dg = fx.createRadialGradient(ix, iy, Hd * 0.1, cx, cy, Math.hypot(cx, cy));
        dg.addColorStop(0, 'rgba(6,10,24,' + (Sx.dark * 0.45).toFixed(3) + ')'); dg.addColorStop(1, 'rgba(2,4,12,' + Sx.dark.toFixed(3) + ')');
        fx.fillStyle = dg; fx.fillRect(0, 0, Wd, Hd);
      }
      fx.globalCompositeOperation = 'lighter'; fx.lineJoin = 'round'; fx.lineCap = 'round';
      // the strike
      if (t > 0.12 && t < 0.56) {
        var head = Math.pow(range(t, 0.13, 0.245), 1.7), vv = t > 0.245 ? Math.floor(t * 46) % 3 : 0;
        var balpha = t < 0.34 ? 1 : 1 - smooth(range(t, 0.34, 0.54));
        drawBolt(fx, bolts[vv], head, balpha * (t > 0.245 ? 0.78 + 0.22 * ((Math.floor(t * 70) % 2)) : 1));
      }
      // cracks: plasma along every shard edge once the crack front has reached it; sparks; micro arcs
      if (t >= T_CRACK) {
        var heat = 1 - 0.55 * smooth(range(t, 0.7, 1.6)), i4;
        edgeBins[0].length = edgeBins[1].length = edgeBins[2].length = edgeBins[3].length = 0;
        for (i = 0; i < shards.length; i++) {
          sh = shards[i]; if (!sh.vis) continue;
          for (k = 0; k < sh.n; k++) {
            var a = smooth(range(t, sh.ea[k], sh.ea[k] + 0.07)) * heat; if (a < 0.02) continue;
            var front = 1 + 1.2 * (1 - smooth(range(t, sh.ea[k], sh.ea[k] + 0.14)));
            i4 = Math.min(3, Math.floor(a * front * 3.2)); edgeBins[i4].push(sh, k);
          }
        }
        var gw = [2.5, 4.5, 6.5, 9], ga2 = [0.04, 0.07, 0.1, 0.15];
        for (i4 = 0; i4 < 4; i4++) {
          var eb = edgeBins[i4]; if (!eb.length) continue;
          fx.strokeStyle = 'rgba(70,190,255,' + ga2[i4] + ')'; fx.lineWidth = gw[i4] * unit; fx.beginPath();
          for (i = 0; i < eb.length; i += 2) { sh = eb[i]; k = eb[i + 1]; var k2 = (k + 1) % sh.n; fx.moveTo(sh.sx[k], sh.sy[k]); fx.lineTo(sh.sx[k2], sh.sy[k2]); }
          fx.stroke();
          fx.strokeStyle = 'rgba(225,248,255,' + (0.35 + i4 * 0.2).toFixed(2) + ')'; fx.lineWidth = (0.9 + i4 * 0.5) * unit; fx.beginPath();
          for (i = 0; i < eb.length; i += 2) { sh = eb[i]; k = eb[i + 1]; var k3 = (k + 1) % sh.n; fx.moveTo(sh.sx[k], sh.sy[k]); fx.lineTo(sh.sx[k3], sh.sy[k3]); }
          fx.stroke();
        }
        // motion-blur trails: each fast shard smears back along where it just was
        if (t > 0.58) {
          var dtp = 0.05; fx.lineCap = 'round';
          for (i = 0; i < shards.length; i++) {
            sh = shards[i]; if (!sh.vis) continue;
            pose(sh, t - dtp, sh.px, sh.py, null); var vis1 = sh.vis; pose(sh, t, sh.sx, sh.sy, null);   // (re-pose current: pose() mutates nx/ny/ks)
            if (!vis1 || sh.ks > 2.6 || sh.csx < -Wd * 0.3 || sh.csx > Wd * 1.3 || sh.csy < -Hd * 0.3 || sh.csy > Hd * 1.3) continue;
            var mvx = 0, mvy = 0; for (k = 0; k < sh.n; k++) { mvx += sh.sx[k] - sh.px[k]; mvy += sh.sy[k] - sh.py[k]; }
            mvx /= sh.n; mvy /= sh.n; var spd = Math.hypot(mvx, mvy);
            if (spd < 3) continue;
            var ta = Math.min(0.5, spd / (Hd * 0.3)) * (1 - smooth(range(t, 2.05, 2.4)));
            fx.strokeStyle = 'rgba(190,230,255,' + (ta * 0.5).toFixed(3) + ')'; fx.lineWidth = 1.2 * unit; fx.beginPath();
            for (k = 0; k < sh.n; k += (mob ? 2 : 1)) { fx.moveTo(sh.sx[k], sh.sy[k]); fx.lineTo(sh.sx[k] - mvx * 1.6, sh.sy[k] - mvy * 1.6); }
            fx.stroke();
            var rr = Math.max(4, sh.rad * (sh.ks || 1) * 0.8);
            fx.strokeStyle = 'rgba(120,190,255,' + (ta * 0.16).toFixed(3) + ')'; fx.lineWidth = rr; fx.beginPath();
            fx.moveTo(sh.csx, sh.csy); fx.lineTo(sh.csx - mvx * 2.2, sh.csy - mvy * 2.2); fx.stroke();
          }
        }
        // sparks
        if (t < 1.7 && dt > 0) {
          spAcc += (mob ? 120 : 300) * dt * (1 - smooth(range(t, 0.9, 1.7)));
          while (spAcc >= 1 && sparks.length < SP_MAX) {
            spAcc -= 1; var ss = shards[Math.floor(rng() * shards.length)];
            if (!ss.vis) continue; var ke = Math.floor(rng() * ss.n); if (t < ss.ea[ke]) continue;
            var k2b = (ke + 1) % ss.n, fpos = rng(), ang = rng() * TAU, spd2 = (70 + rng() * 330) * unit;
            sparks.push({ x: lerp(ss.sx[ke], ss.sx[k2b], fpos), y: lerp(ss.sy[ke], ss.sy[k2b], fpos), vx: Math.cos(ang) * spd2, vy: Math.sin(ang) * spd2 - 40, life: 0, max: 0.12 + rng() * 0.32 });
          }
          spAcc = Math.min(spAcc, 4);
        }
        fx.lineWidth = 1.3 * unit;
        for (i = sparks.length - 1; i >= 0; i--) {
          var sp = sparks[i]; sp.life += dt; if (sp.life >= sp.max) { sparks.splice(i, 1); continue; }
          sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= (1 - 2.4 * dt); sp.vy = sp.vy * (1 - 2.4 * dt) + 220 * dt;
          var la = 1 - sp.life / sp.max; fx.strokeStyle = 'rgba(210,240,255,' + (la * 0.95).toFixed(3) + ')';
          fx.beginPath(); fx.moveTo(sp.x, sp.y); fx.lineTo(sp.x - sp.vx * 0.03, sp.y - sp.vy * 0.03); fx.stroke();
        }
        // micro arcs crawling between the shards
        if (t < 1.5) {
          if ((arcFrame++ & 1) === 0) {
            arcs.length = 0;
            for (i = 0; i < (mob ? 4 : 11); i++) {
              var as = shards[Math.floor(rng() * shards.length)]; if (!as.vis) continue; var ak = Math.floor(rng() * as.n); if (t < as.ea[ak] + 0.03) continue;
              var bx = as.sx[ak], by = as.sy[ak], ang2 = rng() * TAU, L = (10 + rng() * 34) * unit, pts = [[bx, by]];
              for (var q = 1; q <= 3; q++) { ang2 += (rng() - 0.5) * 1.5; bx += Math.cos(ang2) * L / 3; by += Math.sin(ang2) * L / 3; pts.push([bx, by]); }
              arcs.push(pts);
            }
          }
          fx.strokeStyle = 'rgba(200,238,255,0.75)'; fx.lineWidth = 1.1 * unit; fx.beginPath();
          for (i = 0; i < arcs.length; i++) { fx.moveTo(arcs[i][0][0], arcs[i][0][1]); for (k = 1; k < arcs[i].length; k++) fx.lineTo(arcs[i][k][0], arcs[i][k][1]); }
          fx.stroke();
        }
      }
      // impact bloom, shockwave, flash
      if (Sx.flash > 0.004) {
        var br = Hd * (0.22 + 0.55 * Sx.flash), bg = fx.createRadialGradient(ix, iy, 0, ix, iy, br);
        bg.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, Sx.flash * 1.15).toFixed(3) + ')'); bg.addColorStop(0.18, 'rgba(190,230,255,' + (Sx.flash * 0.75).toFixed(3) + ')');
        bg.addColorStop(0.55, 'rgba(70,150,255,' + (Sx.flash * 0.26).toFixed(3) + ')'); bg.addColorStop(1, 'rgba(40,100,255,0)');
        fx.fillStyle = bg; fx.fillRect(0, 0, Wd, Hd);
        fx.fillStyle = 'rgba(225,242,255,' + (Sx.flash * 0.34).toFixed(3) + ')'; fx.fillRect(0, 0, Wd, Hd);
      }
      if (t > T_CRACK && t < 0.95) {
        var sr = (t - T_CRACK) * Wd * 1.5, sa = 1 - range(t, T_CRACK, 0.95);
        fx.strokeStyle = 'rgba(150,215,255,' + (0.5 * sa * sa).toFixed(3) + ')'; fx.lineWidth = (5 + 10 * sa) * unit;
        fx.beginPath(); fx.arc(ix, iy, sr, 0, TAU); fx.stroke();
      }
      fx.globalCompositeOperation = 'source-over';
      lastT = t;
    }

    function build(tl) {
      tl.fromTo(Sx, { push: 1 }, { push: 1.042, duration: T_CRACK, ease: 'power2.in' }, 0);
      tl.fromTo(Sx, { dark: 0 }, { dark: 0.5, duration: 0.24, ease: 'power2.out' }, 0.02);
      tl.to(Sx, { dark: 0, duration: 0.7, ease: 'power1.inOut' }, 0.36);
      tl.fromTo(Sx, { flash: 0 }, { flash: 1, duration: 0.07, ease: 'power3.out' }, 0.25);
      tl.to(Sx, { flash: 0, duration: 0.34, ease: 'power2.out' }, 0.32);
      tl.fromTo(Sx, { glow: 0 }, { glow: 1, duration: 0.16, ease: 'power2.out' }, 0.32);
      tl.to(Sx, { glow: 0.5, duration: 1.2, ease: 'sine.inOut' }, 0.6);
      tl.fromTo(Sx, { zoom: 1.18 }, { zoom: 1.0, duration: 2.10 - T_DIVE, ease: 'power2.inOut' }, T_DIVE);
      tl.call(function () { run.sfx('thunder'); }, null, 0.19);
      tl.call(function () { run.impact(); }, null, T_CRACK);
      tl.call(function () { run.sfx('whoosh'); run.reveal(); }, null, T_DIVE);
    }
    return { dur: DUR, build: build, draw: draw, dispose: function () { sparks.length = 0; } };
  };

  /* ============================================================ JAPANESE — Katana Ink Slash */
  var INK_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var INK_FS = 'uniform sampler2D uMap; uniform vec2 uRes; uniform vec2 uC; uniform vec2 uN; uniform float uSide; uniform float uAmp; uniform float uBleed; uniform float uSeed; uniform vec2 uA; uniform float uExt; uniform vec3 uBow;\n' +
    'varying vec2 vUv;\n' +
    'float hsh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n' +
    'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
    'float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < OCT; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }\n' +
    'void main(){\n' +
    '  vec2 p = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);\n' +
    '  vec2 q = p - uC; float u = clamp((dot(q, uA) / uExt + 1.05) / 2.1, 0.0, 1.0);\n' +
    '  float bow = uBow.x * sin(3.14159265 * u) + uBow.y * sin(6.2831853 * u + 0.4) + uBow.z * pow(smoothstep(0.8, 1.0, u), 2.0);\n' +
    '  float d = dot(q, uN) - bow;\n' +                                  // signed distance (px) to the brush line, + toward the upper-right
    '  float d0 = uSide * d, band = uAmp * 1.4 + uBleed * 1.4 + 10.0;\n' +
    '  vec4 tx = texture2D(uMap, vUv);\n' +
    '  if (d0 > band) { gl_FragColor = vec4(tx.rgb, 1.0); return; }\n' +
    '  if (d0 < -band) discard;\n' +
    '  float n1 = fbm(p * 0.0062 + uSeed), n2 = fbm(p * 0.031 + uSeed * 1.7), n3 = fbm(p * 0.09 + uSeed * 2.3);\n' +
    '  float e = ((n1 - 0.5) * 1.9 + (n2 - 0.5) * 0.7) * uAmp;\n' +   // the torn edge wanders off the straight cut; both halves share it
    '  float dd = uSide * (d - e);\n' +                                   // > 0 : inside this half
    '  float img = smoothstep(-0.8, 0.8, dd);\n' +
    '  float reach = uBleed * (0.35 + 0.95 * n2);\n' +                    // ink wicking out past the torn paper
    '  float outA = 1.0 - smoothstep(0.0, reach, -dd);\n' +
    '  float wet = 0.5 + 0.5 * n3;\n' +
    '  vec3 sumi = vec3(0.028, 0.02, 0.02), verm = mix(vec3(0.851, 0.22, 0.161), vec3(1.0, 0.294, 0.212), n3);\n' +
    '  float fr = smoothstep(reach * 0.25, reach, -dd);\n' +
    '  vec3 bleedCol = mix(sumi, verm, fr * fr * (0.6 + 0.4 * n2));\n' +
    '  float inkIn = (1.0 - smoothstep(0.0, 6.0 + 16.0 * n2, dd)) * 0.9;\n' +
    '  vec3 col = mix(tx.rgb, sumi, inkIn);\n' +
    '  col = mix(col, verm, (1.0 - smoothstep(0.0, 2.4, abs(dd - 1.2))) * 0.38 * wet);\n' +   // thin vermilion line on the paper edge
    '  col = mix(bleedCol, col, img);\n' +
    '  gl_FragColor = vec4(col, max(img, outA * (0.82 + 0.18 * wet)));\n' +
    '}';

  // convex polygon ∩ half-plane (keep n·(p-c) >= 0)
  function halfRect(Wd, Hd, cxp, cyp, nx, ny, sgn) {
    return clipHP([[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]], -nx * sgn, -ny * sgn, -(nx * cxp + ny * cyp) * sgn);
  }

  reg.ink = function (run) {
    var Wd = run.W, Hd = run.H, mob = run.mobile, rng = rngFor(0x1a7c0), cx = Wd / 2, cy = Hd / 2, unit = clamp(Hd / 1080, 0.5, 1.4);
    var DUR = 2.45, T_S0 = 0.30, T_S1 = 0.72, T_END = 2.05;
    var th = 34 * Math.PI / 180, ax = Math.cos(th), ay = Math.sin(th), nx = Math.sin(th), ny = -Math.cos(th);    // slash: top-left → bottom-right; n points to the upper-right
    var ext = 0, extN = 0; [[0, 0], [Wd, 0], [Wd, Hd], [0, Hd]].forEach(function (c) { ext = Math.max(ext, Math.abs((c[0] - cx) * ax + (c[1] - cy) * ay)); extN = Math.max(extN, Math.abs((c[0] - cx) * nx + (c[1] - cy) * ny)); });
    var c2 = run.c2, fx = run.fx, dep = run.dep, land = run.land;
    var Sx = { breath: 1, stroke: 0, sep: 0, zoom: 1.08, sun: 0, dark: 0, glint: 0 };
    var W0 = 0.078 * Hd;                                                   // brush width

    // how far the halves must travel to be fully off-screen
    var Vu = [ax * ext * 1.0 + nx * extN * 0.42, ay * ext * 1.0 + ny * extN * 0.42], K = 1;
    (function () {
      for (var kk = 0.3; kk < 4; kk += 0.05) {
        var poly = halfRect(Wd, Hd, cx, cy, nx, ny, 1).map(function (p) { return [p[0] + Vu[0] * kk, p[1] + Vu[1] * kk]; });
        poly = clipHP(poly, 1, 0, Wd + 4); poly = clipHP(poly, -1, 0, 4); poly = clipHP(poly, 0, 1, Hd + 4); poly = clipHP(poly, 0, -1, 4);
        if (poly.length < 3) { K = kk * 1.12; return; }
      }
      K = 4;
    })();
    var seed = 3.7;

    // warm sun-ray burst, drawn small into its own canvas and layered between the landing frame and the halves (capped: never a whiteout)
    var RS = 0.25, rayC = mkCanvas(Math.max(2, Math.round(Wd * RS)), Math.max(2, Math.round(Hd * RS))), rc = rayC.getContext('2d');
    function drawRays(t) {
      rc.setTransform(1, 0, 0, 1, 0, 0); rc.globalCompositeOperation = 'source-over'; rc.clearRect(0, 0, rayC.width, rayC.height);
      if (Sx.sun < 0.004) return false;
      rc.setTransform(RS, 0, 0, RS, 0, 0); rc.globalCompositeOperation = 'lighter';
      var R = Math.hypot(Wd, Hd) * 0.85, sg = rc.createRadialGradient(cx, cy, 0, cx, cy, Hd * 0.85), i;
      sg.addColorStop(0, 'rgba(255,226,150,' + (0.5 * Sx.sun).toFixed(3) + ')'); sg.addColorStop(0.4, 'rgba(255,190,100,' + (0.2 * Sx.sun).toFixed(3) + ')'); sg.addColorStop(1, 'rgba(255,170,80,0)');
      rc.fillStyle = sg; rc.fillRect(0, 0, Wd, Hd);
      var NR = mob ? 9 : 15;
      for (i = 0; i < NR; i++) {
        var phi = i * (TAU / NR) + hash2(i, 1, 4) * 0.4 + t * 0.04, wdt = 0.03 + hash2(i, 2, 4) * 0.05, amp = 0.2 * Sx.sun * (0.5 + 0.5 * hash2(i, 3, 4));
        var rg = rc.createLinearGradient(cx, cy, cx + Math.cos(phi) * R, cy + Math.sin(phi) * R);
        rg.addColorStop(0, 'rgba(255,224,150,0)'); rg.addColorStop(0.16, 'rgba(255,224,150,' + amp.toFixed(3) + ')'); rg.addColorStop(0.6, 'rgba(255,206,130,' + (amp * 0.45).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,200,120,0)');
        rc.fillStyle = rg;
        for (var pass = 0; pass < 2; pass++) {                       // a wide faint beam under a narrower brighter one: soft, volumetric edges
          var ww = wdt * (pass ? 0.45 : 1.6); rc.globalAlpha = pass ? 0.9 : 0.55;
          rc.beginPath(); rc.moveTo(cx, cy); rc.lineTo(cx + Math.cos(phi - ww) * R, cy + Math.sin(phi - ww) * R); rc.lineTo(cx + Math.cos(phi + ww) * R, cy + Math.sin(phi + ww) * R); rc.closePath(); rc.fill();
        }
        rc.globalAlpha = 1;
      }
      return true;
    }


    // ---------- the brush
    var NB = mob ? 24 : 44, bristles = [], b;
    for (b = 0; b < NB; b++) bristles.push({ o: (b / (NB - 1)) * 2 - 1 + (rng() - 0.5) * (1.6 / NB), a: 0.72 + rng() * 0.28, ph: rng() * 100, wv: 0.7 + rng() * 0.9, lx: 0, ly: 0, on: false });
    function prof(u) {                                                       // half-width of the brush at u: tapered entry, pressed middle, thinning flicked tail
      var entry = Math.pow(smooth(range(u, 0, 0.24)), 0.9), tail = Math.pow(1 - smooth(range(u, 0.76, 1)), 1.3);
      return W0 * 0.5 * (0.08 + 0.92 * entry) * tail * (1 + 0.22 * Math.sin(u * 5.1 + 1.1) + 0.1 * Math.sin(u * 13 + 2) + 0.05 * Math.sin(u * 29));
    }
    var B1 = Hd * 0.03, B2 = Hd * 0.012, B3 = Hd * 0.07;                   // the hand's curve: a bow, a wobble and the flick at the end
    function bowAt(u) { return B1 * Math.sin(Math.PI * u) + B2 * Math.sin(TAU * u + 0.4) + B3 * Math.pow(smooth(range(u, 0.8, 1)), 2); }
    var CX = function (u) { var s = lerp(-ext * 1.05, ext * 1.05, u), off = bowAt(u); return [cx + ax * s + nx * off, cy + ay * s + ny * off]; };
    var strokeC = mkCanvas(Wd, Hd), sc = strokeC.getContext('2d'), uDone = 0, drops = [], DMAX = mob ? 34 : 86;
    sc.lineCap = 'round'; sc.lineJoin = 'round';
    function strokeTo(h) {
      h = clamp(h, 0, 1);
      if (h <= uDone) return;
      var du = 1 / (mob ? 150 : 230), u = uDone;
      while (u < h) {
        var un = Math.min(h, u + du), c0 = CX(u), c1 = CX(un), pw = prof(un), pn = Math.max(prof(u), 0.01);
        var dry = smooth(range(un, 0.3, 1)) * 0.85;
        // wet body (core of the stroke)
        sc.globalCompositeOperation = 'source-over';
        sc.strokeStyle = 'rgba(9,7,8,' + (0.95 - 0.45 * dry * dry).toFixed(3) + ')'; sc.lineWidth = Math.max(0.8, pw * 2 * (0.5 - 0.2 * dry)); sc.beginPath(); sc.moveTo(c0[0], c0[1]); sc.lineTo(c1[0], c1[1]); sc.stroke();
        for (b = 0; b < NB; b++) {
          var br = bristles[b], edge = Math.abs(br.o);
          var w0 = (vnoise(u * 8 + br.ph, b * 1.7, 3) - 0.5) * pn * 0.3 + (vnoise(u * 60 + br.ph, b * 3.1, 1) - 0.5) * pn * 0.06;
          var w1 = (vnoise(un * 8 + br.ph, b * 1.7, 3) - 0.5) * pw * 0.3 + (vnoise(un * 60 + br.ph, b * 3.1, 1) - 0.5) * pw * 0.06;
          var lat0 = br.o * pn + w0 * edge, lat1 = br.o * pw + w1 * edge;
          var kas = dry * (0.3 + 0.7 * edge) + 0.3 * edge * edge * edge, broken = u > 0.04 && vnoise(un * 36 * br.wv + br.ph, b * 7.3, 2) < kas * 0.98;
          var x0 = c0[0] + nx * lat0, y0 = c0[1] + ny * lat0, x1 = c1[0] + nx * lat1, y1 = c1[1] + ny * lat1, lw = Math.max(0.7, (2 * pw / NB) * 1.6);
          if (edge > 0.7 && !broken && pw > 2 && vnoise(un * 14 + br.ph, b * 2.3, 5) > 0.3) {     // a subtle vermilion bleed hugging the wet edge, beneath the black
            sc.globalCompositeOperation = 'destination-over';
            var sgn = br.o > 0 ? 1 : -1, bo = pw * 0.1 + 3 * unit;
            sc.strokeStyle = edge > 0.9 ? 'rgba(255,75,54,0.2)' : 'rgba(217,56,41,0.26)'; sc.lineWidth = lw * (edge > 0.9 ? 3.6 : 2.6);
            sc.beginPath(); sc.moveTo(x0 + nx * sgn * bo, y0 + ny * sgn * bo); sc.lineTo(x1 + nx * sgn * bo, y1 + ny * sgn * bo); sc.stroke();
            sc.globalCompositeOperation = 'source-over';
          }
          if (!broken) { sc.strokeStyle = 'rgba(8,6,7,' + (br.a * (0.96 - 0.3 * kas)).toFixed(3) + ')'; sc.lineWidth = lw; sc.beginPath(); sc.moveTo(x0, y0); sc.lineTo(x1, y1); sc.stroke(); }
        }
        // flying ink: droplets and a fine spray along the velocity of the stroke
        if (drops.length < DMAX && u > 0.04 && rng() < 0.16 * (0.4 + pw / (W0 * 0.5))) {
          var sgn2 = rng() < 0.5 ? -1 : 1, sp = (260 + rng() * 520) * unit, lat = sgn2 * pw * (0.5 + rng() * 1.1), vermil = rng() < 0.32;
          drops.push({ x: c1[0] + nx * lat, y: c1[1] + ny * lat, vx: ax * sp + nx * sgn2 * (60 + rng() * 260) * unit, vy: ay * sp + ny * sgn2 * (60 + rng() * 260) * unit, r: (1.4 + rng() * rng() * 6.5) * unit, v: vermil, born: u, rest: false });
          if (drops.length < DMAX - 3) for (var sj = 0; sj < 3; sj++) drops.push({ x: c1[0] + nx * lat, y: c1[1] + ny * lat, vx: ax * sp * (0.7 + rng() * 0.6) + (rng() - 0.5) * 180 * unit, vy: ay * sp * (0.7 + rng() * 0.6) + (rng() - 0.5) * 180 * unit, r: (0.6 + rng() * 1.3) * unit, v: vermil, born: u, rest: false });
        }
        u = un;
      }
      uDone = h;
    }

    var inkC = null, baked = false;   // baked picture after the stroke: departing frame (as breathed) + ink

    // ---------- halves: GL (ShaderMaterial) or 2D
    var G = run.acquireGL(), gs = null, FOV = 50, FL = (Hd / 2) / Math.tan(FOV * Math.PI / 360);
    var AMP = 27 * unit, BLEED0 = 11 * unit, BLEED1 = 34 * unit;
    if (G) {
      try {
        var T = G.THREE, scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, Wd / Hd, FL * 0.04, FL * 4); cam.position.set(0, 0, FL);
        var landTex = canvasTex(G, land);
        var plane = new T.Mesh(new T.PlaneGeometry(Wd, Hd), new T.MeshBasicMaterial({ map: landTex, depthTest: false, depthWrite: false })); plane.renderOrder = 0;
        scene.add(plane); G.disposables.push(plane.geometry, plane.material);
        var rayTex = canvasTex(G, rayC);
        var rayPlane = new T.Mesh(new T.PlaneGeometry(Wd, Hd), new T.MeshBasicMaterial({ map: rayTex, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false })); rayPlane.renderOrder = 1; rayPlane.visible = false;
        scene.add(rayPlane); G.disposables.push(rayPlane.geometry, rayPlane.material);
        gs = { scene: scene, cam: cam, plane: plane, landTex: landTex, ver: run.landVersion, halves: null, inkTex: null, rayTex: rayTex, rayPlane: rayPlane };
        G.renderer.render(scene, cam);
      } catch (err) { try { console.warn('[ISM_OPENINGS] WebGL scene failed, using 2D canvas:', err && err.message); } catch (e) {} run.dropGL(); info.note = 'webgl-scene-failed: ' + (err && err.message); G = null; gs = null; }
    }
    function glHalves() {
      var T = G.THREE;
      gs.inkTex = canvasTex(G, inkC);
      var geo = new T.PlaneGeometry(Wd, Hd); G.disposables.push(geo);
      gs.halves = [1, -1].map(function (side) {
        var mat = new T.ShaderMaterial({
          uniforms: { uMap: { value: gs.inkTex }, uRes: { value: new T.Vector2(Wd, Hd) }, uC: { value: new T.Vector2(cx, cy) }, uN: { value: new T.Vector2(nx, ny) }, uSide: { value: side }, uAmp: { value: AMP }, uBleed: { value: BLEED0 }, uSeed: { value: seed }, uA: { value: new T.Vector2(ax, ay) }, uExt: { value: ext }, uBow: { value: new T.Vector3(B1, B2, B3) } },
          vertexShader: INK_VS, fragmentShader: INK_FS, transparent: true, depthTest: false, depthWrite: false, defines: { OCT: mob ? 3 : 4 }
        });
        var m = new T.Mesh(geo, mat); m.renderOrder = 2; gs.scene.add(m); G.disposables.push(mat);
        return m;
      });
      G.renderer.render(gs.scene, gs.cam);            // compile the ink shader before it's needed
    }

    // ragged torn edge (2D fallback): same idea as the GLSL — a noisy polyline along the cut
    var edgePts = null, drips = null;
    function edgeFn(s) { return ((fbm(s * 0.0062, 0.5, seed, 4) - 0.5) * 1.9 + (fbm(s * 0.031, 1.5, seed * 1.7, 3) - 0.5) * 0.7) * AMP; }
    function buildEdge() {
      edgePts = []; var step = mob ? 16 : 9;
      for (var s = -ext * 1.2; s <= ext * 1.2; s += step) { var e = edgeFn(s) + bowAt((s + ext * 1.05) / (ext * 2.1)); edgePts.push([cx + ax * s + nx * e, cy + ay * s + ny * e, e, s]); }
      drips = []; for (var i = 0; i < (mob ? 22 : 46); i++) drips.push({ k: Math.floor(rng() * edgePts.length), len: 0.3 + rng() * 1.2, w: (1.2 + rng() * 3.4) * unit, v: rng() < 0.3 });
    }
    function half2D(side, T, sepv) {
      var P = edgePts, BIG = Math.hypot(Wd, Hd) * 1.5, bl = lerp(BLEED0, BLEED1, sepv), i;
      c2.save(); c2.translate(T[0], T[1]);
      c2.beginPath(); c2.moveTo(P[0][0], P[0][1]); for (i = 1; i < P.length; i++) c2.lineTo(P[i][0], P[i][1]);
      c2.lineTo(P[P.length - 1][0] + nx * side * BIG, P[P.length - 1][1] + ny * side * BIG); c2.lineTo(P[0][0] + nx * side * BIG, P[0][1] + ny * side * BIG); c2.closePath();
      c2.save(); c2.clip(); c2.drawImage(inkC, 0, 0); c2.restore();
      // ink bleeding out of the torn edge: vermilion halo, sumi core, ragged drips running off it
      c2.lineCap = 'round'; c2.lineJoin = 'round';
      var offs = [[bl * 0.95, 'rgba(217,56,41,0.22)', bl * 0.7], [bl * 0.6, 'rgba(255,75,54,0.16)', bl * 0.45], [bl * 0.28, 'rgba(10,7,8,0.9)', bl * 0.5]];
      for (i = 0; i < offs.length; i++) {
        c2.strokeStyle = offs[i][1]; c2.lineWidth = offs[i][2]; c2.beginPath();
        for (var k = 0; k < P.length; k++) { var ox = P[k][0] - nx * side * offs[i][0] * 0.5, oy = P[k][1] - ny * side * offs[i][0] * 0.5; if (k) c2.lineTo(ox, oy); else c2.moveTo(ox, oy); }
        c2.stroke();
      }
      c2.strokeStyle = 'rgba(8,6,7,0.95)'; c2.lineWidth = Math.max(2, bl * 0.22); c2.beginPath();
      for (i = 0; i < P.length; i++) { if (i) c2.lineTo(P[i][0], P[i][1]); else c2.moveTo(P[i][0], P[i][1]); } c2.stroke();
      c2.strokeStyle = 'rgba(217,56,41,0.55)'; c2.lineWidth = 1.6 * unit; c2.setLineDash([9, 7, 3, 12]); c2.beginPath();
      for (i = 0; i < P.length; i++) { var qx = P[i][0] - nx * side * 2, qy = P[i][1] - ny * side * 2; if (i) c2.lineTo(qx, qy); else c2.moveTo(qx, qy); } c2.stroke(); c2.setLineDash([]);
      for (i = 0; i < drips.length; i++) {
        var dr = drips[i], p = P[dr.k], L = dr.len * bl * 1.5 * sepv + 3;
        c2.fillStyle = dr.v ? 'rgba(217,56,41,0.8)' : 'rgba(10,7,8,0.9)'; c2.beginPath();
        c2.ellipse(p[0] - nx * side * L * 0.5, p[1] - ny * side * L * 0.5, dr.w, L * 0.5 + dr.w, Math.atan2(ny, nx) + Math.PI / 2, 0, TAU); c2.fill();
      }
      c2.restore();
    }

    // ---------- petals
    var NP = mob ? 18 : 38, petals = [];
    info.detail = { petals: NP, bristles: NB, droplets: DMAX, mobile: mob };
    for (b = 0; b < NP; b++) {
      var s0 = lerp(-ext * 0.9, ext * 0.9, rng()), ang = Math.atan2(ay, ax) + (rng() - 0.5) * 0.9, sp0 = (280 + rng() * 620) * unit;
      petals.push({
        sp: 0.78 + rng() * 0.95, x: cx + ax * s0, y: cy + ay * s0, v0x: Math.cos(ang) * sp0 + nx * (rng() - 0.3) * 240 * unit, v0y: Math.sin(ang) * sp0 + ny * (rng() - 0.3) * 240 * unit,
        wx: (60 + rng() * 140) * unit, wy: (24 + rng() * 60) * unit, ph: rng() * TAU, fr: 1.6 + rng() * 2.4, amp: (16 + rng() * 34) * unit, size: (5.5 + rng() * 7) * unit,
        rot: rng() * TAU, rv: (rng() - 0.5) * 4, flip: 1.5 + rng() * 3, col: rng() < 0.5 ? '255,190,204' : rng() < 0.6 ? '250,168,186' : '255,222,230'
      });
    }
    function drawPetal(p, t) {
      var tau = t - p.sp; if (tau < 0) return;
      var k = 2.1, e = (1 - Math.exp(-k * tau)) / k;
      var x = p.x + p.v0x * e + p.wx * tau + Math.sin(tau * p.fr + p.ph) * p.amp, y = p.y + p.v0y * e + p.wy * tau + Math.cos(tau * p.fr * 0.8 + p.ph) * p.amp * 0.6;
      var a = smooth(range(tau, 0, 0.18)) * (1 - smooth(range(t, DUR - 0.34, DUR - 0.04)));
      if (a < 0.01 || x < -60 || x > Wd + 60 || y < -60 || y > Hd + 60) return;
      var sz = p.size, fl = Math.cos(tau * p.flip + p.ph);
      fx.save(); fx.translate(x, y); fx.rotate(p.rot + p.rv * tau); fx.scale(1, 0.25 + 0.75 * Math.abs(fl));
      fx.globalAlpha = a * 0.8; fx.fillStyle = 'rgb(' + p.col + ')';
      fx.beginPath(); fx.moveTo(0, -sz); fx.bezierCurveTo(sz * 0.95, -sz * 0.6, sz * 0.7, sz * 0.62, 0, sz); fx.bezierCurveTo(-sz * 0.7, sz * 0.62, -sz * 0.95, -sz * 0.6, 0, -sz); fx.fill();
      fx.globalAlpha = a * 0.55; fx.strokeStyle = 'rgba(176,84,112,0.75)'; fx.lineWidth = Math.max(0.6, sz * 0.06); fx.beginPath(); fx.moveTo(0, -sz * 0.7); fx.lineTo(0, sz * 0.75); fx.stroke();
      fx.restore();
    }

    // ---------- draw
    var lastT = 0;
    function draw(t, dt) {
      var i;
      if (gs && !run.gl) { gs = null; G = null; if (baked && !edgePts) buildEdge(); }   // WebGL dropped mid-flight: continue on the 2D canvas
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, Wd, Hd); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1;
      // tiny recoil as the stroke lands
      var sa = t > T_S0 && t < 0.62 ? 3.2 * unit * Math.pow(1 - range(t, T_S0, 0.62), 2) : 0;
      if (sa && !run.skipped) run.shake(Math.sin(t * 131) * sa, Math.cos(t * 97) * sa * 0.7); else run.shake(0, 0);

      if (t < T_S1) {
        strokeTo(Sx.stroke);
        c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
        c2.fillStyle = '#050507'; c2.fillRect(0, 0, Wd, Hd);
        c2.save(); c2.translate(cx, cy); c2.scale(Sx.breath, Sx.breath); c2.translate(-cx, -cy); c2.drawImage(dep, 0, 0); c2.restore();
        c2.drawImage(strokeC, 0, 0);
      } else {
        if (!baked) {                                                              // dep (as breathed) + stroke → one picture the halves are cut from
          strokeTo(1);
          var tmpC = mkCanvas(Wd, Hd), tc = tmpC.getContext('2d');
          tc.fillStyle = '#050507'; tc.fillRect(0, 0, Wd, Hd);
          tc.save(); tc.translate(cx, cy); tc.scale(Sx.breath, Sx.breath); tc.translate(-cx, -cy); tc.drawImage(dep, 0, 0); tc.restore();
          tc.drawImage(strokeC, 0, 0);
          inkC = tmpC; baked = true;
          if (gs) glHalves(); else buildEdge();
        }
        var e = Sx.sep, Tv = [Vu[0] * K * e, Vu[1] * K * e], bl = lerp(BLEED0, BLEED1, e);
        if (gs) {
          if (gs.ver !== run.landVersion) { gs.landTex.needsUpdate = true; gs.ver = run.landVersion; }
          gs.plane.scale.set(Sx.zoom, Sx.zoom, 1);
          gs.rayPlane.visible = drawRays(t); if (gs.rayPlane.visible) gs.rayTex.needsUpdate = true;
          gs.halves[0].position.set(Tv[0], -Tv[1], 0); gs.halves[1].position.set(-Tv[0], Tv[1], 0);
          gs.halves[0].material.uniforms.uBleed.value = bl; gs.halves[1].material.uniforms.uBleed.value = bl;
          if (G.canvas.style.visibility !== 'visible') { G.canvas.style.visibility = 'visible'; run.c2el.style.visibility = 'hidden'; }
          G.renderer.render(gs.scene, gs.cam);
        } else {
          c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
          c2.fillStyle = '#05060a'; c2.fillRect(0, 0, Wd, Hd);
          c2.save(); c2.translate(cx, cy); c2.scale(Sx.zoom, Sx.zoom); c2.translate(-cx, -cy); c2.drawImage(land, 0, 0); c2.restore();
          if (drawRays(t)) { c2.globalCompositeOperation = 'lighter'; c2.drawImage(rayC, 0, 0, Wd, Hd); c2.globalCompositeOperation = 'source-over'; }
          half2D(1, Tv, e); half2D(-1, [-Tv[0], -Tv[1]], e);
        }
      }

      // ---------- fx layer
      if (Sx.dark > 0.003) {                                                      // hush: the edges of the world pull in
        var vg = fx.createRadialGradient(cx, cy, Math.min(Wd, Hd) * 0.25, cx, cy, Math.hypot(cx, cy));
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,2,4,' + Sx.dark.toFixed(3) + ')'); fx.fillStyle = vg; fx.fillRect(0, 0, Wd, Hd);
      }
      if (Sx.glint > 0.004 && t < T_S1) {                                        // razor glint along the diagonal
        var sx0 = cx - ax * ext * 1.05, sy0 = cy - ay * ext * 1.05, sx1 = cx + ax * ext * 1.05, sy1 = cy + ay * ext * 1.05;
        fx.save(); fx.globalCompositeOperation = 'lighter'; fx.lineCap = 'round';
        var gpos = smooth(range(t, 0.03, 0.30)), gx = lerp(sx0, sx1, gpos), gy = lerp(sy0, sy1, gpos);
        fx.strokeStyle = 'rgba(214,224,240,' + (0.10 * Sx.glint).toFixed(3) + ')'; fx.lineWidth = 1.2 * unit; fx.beginPath(); fx.moveTo(sx0, sy0); fx.lineTo(sx1, sy1); fx.stroke();
        var lg = fx.createLinearGradient(gx - ax * 260 * unit, gy - ay * 260 * unit, gx + ax * 260 * unit, gy + ay * 260 * unit);
        lg.addColorStop(0, 'rgba(235,242,255,0)'); lg.addColorStop(0.5, 'rgba(245,249,255,' + (0.78 * Sx.glint).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(235,242,255,0)');
        fx.strokeStyle = lg; fx.lineWidth = 1.8 * unit; fx.beginPath(); fx.moveTo(gx - ax * 260 * unit, gy - ay * 260 * unit); fx.lineTo(gx + ax * 260 * unit, gy + ay * 260 * unit); fx.stroke();
        var fg = fx.createRadialGradient(gx, gy, 0, gx, gy, 34 * unit); fg.addColorStop(0, 'rgba(255,255,255,' + (0.7 * Sx.glint).toFixed(3) + ')'); fg.addColorStop(1, 'rgba(255,255,255,0)');
        fx.fillStyle = fg; fx.fillRect(gx - 40 * unit, gy - 40 * unit, 80 * unit, 80 * unit);
        fx.restore();
      }
      // ink droplets: fly along the stroke's velocity, settle as splatter, then thin into warm mist
      var mist = smooth(range(t, 1.5, 2.3));
      for (i = 0; i < drops.length; i++) {
        var d = drops[i]; if (t < T_S0 + d.born * (T_S1 - T_S0) * 0.85) continue;
        if (!d.rest && dt > 0) {
          d.x += d.vx * dt; d.y += d.vy * dt; var dr = Math.exp(-3.4 * dt); d.vx *= dr; d.vy *= dr;
          if (Math.hypot(d.vx, d.vy) < 24 * unit) d.rest = true;
        }
        var al = 1 - mist; if (al < 0.01) continue;
        var spd = Math.hypot(d.vx, d.vy);
        if (mist > 0.01) { var mg = fx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * (2 + 4 * mist)); mg.addColorStop(0, 'rgba(255,226,186,' + (0.3 * mist * (1 - mist * 0.6)).toFixed(3) + ')'); mg.addColorStop(1, 'rgba(255,214,170,0)'); fx.fillStyle = mg; fx.fillRect(d.x - d.r * 7, d.y - d.r * 7, d.r * 14, d.r * 14); }
        fx.globalAlpha = al; fx.fillStyle = d.v ? '#d93829' : '#0b0708';
        fx.beginPath(); fx.ellipse(d.x, d.y, d.r * (1 + Math.min(2.6, spd / (260 * unit))), d.r, Math.atan2(d.vy, d.vx), 0, TAU); fx.fill();
        if (d.v) { fx.fillStyle = 'rgba(255,75,54,0.55)'; fx.beginPath(); fx.arc(d.x, d.y, d.r * 1.5, 0, TAU); fx.fill(); }
      }
      fx.globalAlpha = 1;
      // sakura
      if (t > 0.78) for (i = 0; i < petals.length; i++) drawPetal(petals[i], t);
      lastT = t;
    }

    function build(tl) {
      tl.fromTo(Sx, { breath: 1 }, { breath: 1.014, duration: T_S0, ease: 'sine.inOut' }, 0);
      tl.fromTo(Sx, { dark: 0 }, { dark: 0.5, duration: 0.26, ease: 'power2.out' }, 0.02);
      tl.to(Sx, { dark: 0, duration: 0.9, ease: 'power1.inOut' }, 0.5);
      tl.fromTo(Sx, { glint: 0 }, { glint: 1, duration: 0.22, ease: 'power1.out' }, 0.04);
      tl.to(Sx, { glint: 0, duration: 0.06, ease: 'none' }, 0.30);
      tl.fromTo(Sx, { stroke: 0 }, { stroke: 1, duration: T_S1 - T_S0, ease: 'power1.out' }, T_S0);
      tl.fromTo(Sx, { sep: 0 }, { sep: 1, duration: T_END - T_S1, ease: 'power3.inOut' }, T_S1);
      tl.fromTo(Sx, { zoom: 1.08 }, { zoom: 1.0, duration: T_END - T_S1 + 0.1, ease: 'power2.out' }, T_S1);
      tl.fromTo(Sx, { sun: 0 }, { sun: 0.72, duration: 0.5, ease: 'power2.out' }, T_S1 + 0.05);
      tl.to(Sx, { sun: 0, duration: 1.0, ease: 'power1.inOut' }, 1.5);
      tl.call(function () { run.impact(); run.sfx('slash'); }, null, T_S0);
      tl.call(function () { run.sfx('whoosh'); run.reveal(); }, null, T_S1 + 0.04);
    }
    return { dur: DUR, build: build, draw: draw, dispose: function () { drops.length = 0; } };
  };

  /* ============================================================ NORSE — Yggdrasil's roots tear the gate and drag you down (2D canvas; works from file://) */
  register('roots', function (run) {
    var Wd = run.W, Hd = run.H, mob = run.mobile, rng = rngFor(0x9d2a71), cx = Wd / 2, cy = Hd / 2, unit = clamp(Hd / 1080, 0.5, 1.4);
    var DUR = 3.05, T_CRACK = 0.18, T_BURST = 0.62, T_DRAG = 1.55, T_FADE = 2.45;
    var c2 = run.c2, fx = run.fx, dep = run.dep, land = run.land;
    var Sx = { breath: 1, frost: 0, crack: 0, rupt: 0, grow: 0, flash: 0, drag: 0, fade: 1, dark: 0 };
    var seed = 5.3;

    // ---------- the plate: an ancient gate split by frost-covered roots, aurora beyond (procedural fallback when it has not loaded)
    var plate = new Image(), plateOk = false;
    plate.onload = function () { plateOk = true; };
    plate.src = (Wd < Hd) ? 'assets/mobile/opening-norse-roots-mobile.webp' : 'assets/desktop/opening-norse-roots.webp';
    function drawPlate(ctx, zoom, oy) {
      if (plateOk && plate.naturalWidth) {
        var iw = plate.naturalWidth, ih = plate.naturalHeight, k = Math.max(Wd / iw, Hd / ih) * zoom;
        var dw = iw * k, dh = ih * k;
        ctx.drawImage(plate, (Wd - dw) / 2, (Hd - dh) / 2 + oy, dw, dh);
      } else {
        var g = ctx.createRadialGradient(cx, cy * 0.7, 0, cx, cy * 0.7, Hd * 0.8);
        g.addColorStop(0, '#5fb59a'); g.addColorStop(0.35, '#1d3a40'); g.addColorStop(1, '#05080b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
      }
    }

    // ---------- cracks: jagged lines radiating from the centre of the gate
    var cracks = [], NC = mob ? 9 : 15, i, j;
    for (i = 0; i < NC; i++) {
      var ang = (i / NC) * TAU + (rng() - 0.5) * 0.4, len = Math.hypot(Wd, Hd) * (0.35 + rng() * 0.3), pts = [[cx, cy * 0.95]], a = ang, px = cx, py = cy * 0.95, st = len / 22;
      for (j = 0; j < 22; j++) { a += (rng() - 0.5) * 0.7; px += Math.cos(a) * st; py += Math.sin(a) * st * 0.9; pts.push([px, py]); }
      cracks.push({ pts: pts, w: (1.2 + rng() * 2.2) * unit, delay: rng() * 0.3 });
    }

    // ---------- roots: thick bark tendrils grow in from the lower edges toward the split, branching as they go
    var roots = [];
    function grow(x, y, a, len, w, delay, depth) {
      var pts = [[x, y]], ws = [w], n = Math.max(10, Math.round(len / (18 * unit))), st = len / n, bend = (rng() - 0.5) * 0.09, px = x, py = y;
      for (var k = 0; k < n; k++) {
        a += bend + (rng() - 0.5) * 0.3; bend += (rng() - 0.5) * 0.03; bend = clamp(bend, -0.14, 0.14);
        px += Math.cos(a) * st; py += Math.sin(a) * st; pts.push([px, py]); ws.push(w * (1 - 0.86 * (k + 1) / n));
        if (depth > 0 && k > 3 && k < n - 3 && rng() < 0.13) grow(px, py, a + (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.6), len * (0.3 + rng() * 0.25), ws[k] * 0.62, delay + (k / n) * 0.55, depth - 1);
      }
      roots.push({ pts: pts, ws: ws, delay: delay, speed: 0.95, main: depth === 2 });
    }
    var NR = mob ? 6 : 10;
    for (i = 0; i < NR; i++) {
      var side = i % 5, sx, sy, sa;
      if (side < 3) { sx = Wd * (0.08 + (i / NR) * 0.84 + (rng() - 0.5) * 0.06); sy = Hd * 1.04; sa = Math.atan2(cy * 0.85 - sy, cx + (sx - cx) * 0.25 - sx) + (rng() - 0.5) * 0.3; }
      else if (side === 3) { sx = -Wd * 0.03; sy = Hd * (0.6 + rng() * 0.35); sa = -0.5 + (rng() - 0.5) * 0.5; }
      else { sx = Wd * 1.03; sy = Hd * (0.6 + rng() * 0.35); sa = Math.PI + 0.5 + (rng() - 0.5) * 0.5; }
      grow(sx, sy, sa, Hd * (0.55 + rng() * 0.4), (34 + rng() * 26) * unit, rng() * 0.22, 2);
    }

    // ---------- frost crystals creeping in from the edges + drifting snow
    var crystals = [], NX = mob ? 40 : 90;
    for (i = 0; i < NX; i++) {
      var e = rng(), ex, ey;
      if (e < 0.5) { ex = rng() * Wd; ey = rng() < 0.5 ? rng() * Hd * 0.12 : Hd - rng() * Hd * 0.12; } else { ey = rng() * Hd; ex = rng() < 0.5 ? rng() * Wd * 0.1 : Wd - rng() * Wd * 0.1; }
      crystals.push({ x: ex, y: ey, r: (6 + rng() * 22) * unit, a: rng() * TAU, ph: rng() * 0.6, n: 3 + Math.floor(rng() * 3) });
    }
    var flakes = [], NF = mob ? 50 : 120;
    for (i = 0; i < NF; i++) flakes.push({ x: rng() * Wd, y: rng() * Hd, v: (60 + rng() * 160) * unit, s: (0.8 + rng() * 2.2) * unit, ph: rng() * TAU, a: 0.3 + rng() * 0.6 });
    var streaks = [], NS = mob ? 26 : 56;
    for (i = 0; i < NS; i++) streaks.push({ x: rng() * Wd, y: rng() * Hd, len: (0.14 + rng() * 0.4) * Hd, v: (0.5 + rng() * 1.3), w: (0.8 + rng() * 2.2) * unit, g: rng() < 0.35 });

    function crackEdgeR(th) { return (0.78 + (fbm(Math.cos(th) * 1.9 + 3, Math.sin(th) * 1.9 + 3, seed, 3) - 0.5) * 0.9); }
    var RX = Wd / Hd > 1 ? 1 : 0.8;

    function draw(t, dt) {
      var pull = smooth(Sx.drag), off = -pull * Hd;
      // tremble while the gate cracks, harder at the burst
      var sh = t < T_DRAG ? (1.2 + 5 * smooth(range(t, T_CRACK, T_BURST)) * (1 - 0.6 * range(t, T_BURST, T_BURST + 0.9))) * unit : 0;
      if (sh && !run.skipped && t > 0.1) run.shake(Math.sin(t * 121) * sh, Math.cos(t * 89) * sh * 0.7); else run.shake(0, 0);
      c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
      c2.fillStyle = '#050608'; c2.fillRect(0, 0, Wd, Hd);
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, Wd, Hd); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1;

      // ----- the stack (departing gate, then the ruptured plate), lifted off as the roots drag you down
      c2.save();
      c2.translate(0, off); c2.translate(cx, cy); c2.scale(1 + pull * 0.18, 1 + pull * 0.18); c2.translate(-cx, -cy);
      c2.save(); c2.translate(cx, cy); c2.scale(Sx.breath, Sx.breath); c2.translate(-cx, -cy); c2.drawImage(dep, 0, 0); c2.restore();
      if (Sx.rupt > 0.002) {
        var R0 = Sx.rupt * Math.hypot(Wd, Hd) * 0.62, NP = 72, ccy = cy * 0.95, th, rr, X, Y;
        c2.save(); c2.beginPath();
        for (i = 0; i <= NP; i++) { th = (i / NP) * TAU; rr = R0 * crackEdgeR(th); X = cx + Math.cos(th) * rr * RX; Y = ccy + Math.sin(th) * rr; if (i) c2.lineTo(X, Y); else c2.moveTo(X, Y); }
        c2.closePath(); c2.clip();
        drawPlate(c2, 1.0 + 0.1 * Sx.rupt, 0);
        c2.restore();
        // the torn rim: green aurora glow under frost white
        c2.lineJoin = 'round';
        for (var pass = 0; pass < 2; pass++) {
          c2.beginPath();
          for (i = 0; i <= NP; i++) { th = (i / NP) * TAU; rr = R0 * crackEdgeR(th); X = cx + Math.cos(th) * rr * RX; Y = ccy + Math.sin(th) * rr; if (i) c2.lineTo(X, Y); else c2.moveTo(X, Y); }
          c2.closePath();
          c2.strokeStyle = pass ? 'rgba(225,245,255,' + (0.55 * (1 - Sx.rupt * 0.5)).toFixed(3) + ')' : 'rgba(110,240,180,' + (0.35 * (1 - Sx.rupt * 0.6)).toFixed(3) + ')';
          c2.lineWidth = (pass ? 2 : 9) * unit; c2.stroke();
        }
      }
      // cracks across the departing gate
      if (Sx.crack > 0.003) {
        c2.lineCap = 'round'; c2.lineJoin = 'round';
        for (i = 0; i < cracks.length; i++) {
          var ck = cracks[i], g = clamp((Sx.crack - ck.delay) / (1 - ck.delay), 0, 1); if (g <= 0) continue;
          var nseg = Math.max(1, Math.floor(g * (ck.pts.length - 1)));
          c2.beginPath(); c2.moveTo(ck.pts[0][0], ck.pts[0][1]); for (j = 1; j <= nseg; j++) c2.lineTo(ck.pts[j][0], ck.pts[j][1]);
          c2.strokeStyle = 'rgba(110,240,180,' + (0.22 * (1 - Sx.rupt)).toFixed(3) + ')'; c2.lineWidth = ck.w * 4; c2.stroke();
          c2.strokeStyle = 'rgba(8,10,12,' + (0.9 * (1 - Sx.rupt * 0.8)).toFixed(3) + ')'; c2.lineWidth = ck.w * 1.4; c2.stroke();
          c2.strokeStyle = 'rgba(225,245,255,' + (0.7 * (1 - Sx.rupt)).toFixed(3) + ')'; c2.lineWidth = Math.max(0.7, ck.w * 0.4); c2.stroke();
        }
      }
      c2.restore();

      // ----- the new world, rising from below as the roots haul you down
      if (pull > 0.001) {
        c2.save();
        var ly = Hd * (1 - pull), ls = 1 + (1 - pull) * 0.1;
        c2.translate(0, ly); c2.translate(cx, cy); c2.scale(ls, ls); c2.translate(-cx, -cy);
        c2.drawImage(land, 0, 0); c2.restore();
        var sg = c2.createLinearGradient(0, ly - 70 * unit, 0, ly + 90 * unit);
        sg.addColorStop(0, 'rgba(185,215,232,0)'); sg.addColorStop(0.45, 'rgba(185,225,240,' + (0.4 * (1 - pull)).toFixed(3) + ')'); sg.addColorStop(1, 'rgba(110,240,180,0)');
        c2.fillStyle = sg; c2.fillRect(0, ly - 70 * unit, Wd, 160 * unit);
      }

      // ----- fx: frost creeping in, roots bursting through, streaks, flash
      var fa = Sx.fade;
      fx.save(); fx.translate(0, off);
      if (Sx.frost > 0.004) {
        var fg = fx.createRadialGradient(cx, cy, Math.min(Wd, Hd) * 0.3, cx, cy, Math.hypot(cx, cy));
        fg.addColorStop(0, 'rgba(185,215,232,0)'); fg.addColorStop(1, 'rgba(198,226,242,' + (0.45 * Sx.frost * fa).toFixed(3) + ')');
        fx.fillStyle = fg; fx.fillRect(0, -Hd, Wd, Hd * 3);
        fx.lineCap = 'round';
        for (i = 0; i < crystals.length; i++) {
          var cr = crystals[i], cg = clamp((Sx.frost - cr.ph) / 0.4, 0, 1) * fa; if (cg <= 0.01) continue;
          fx.strokeStyle = 'rgba(225,244,255,' + (0.6 * cg).toFixed(3) + ')'; fx.lineWidth = Math.max(0.8, unit * 1.2);
          fx.beginPath(); for (j = 0; j < cr.n; j++) { var aa = cr.a + (j / cr.n) * Math.PI; fx.moveTo(cr.x - Math.cos(aa) * cr.r * cg, cr.y - Math.sin(aa) * cr.r * cg); fx.lineTo(cr.x + Math.cos(aa) * cr.r * cg, cr.y + Math.sin(aa) * cr.r * cg); } fx.stroke();
        }
      }
      if (Sx.grow > 0.002) {
        fx.lineCap = 'round'; fx.lineJoin = 'round';
        for (i = 0; i < roots.length; i++) {
          var rt = roots[i], gg = clamp((Sx.grow * 1.35 - rt.delay) * rt.speed, 0, 1); if (gg <= 0) continue;
          var ns = Math.max(1, Math.floor(gg * (rt.pts.length - 1)));
          for (var pass2 = 0; pass2 < 3; pass2++) {
            for (j = 1; j <= ns; j++) {
              var p0 = rt.pts[j - 1], p1 = rt.pts[j], wv = rt.ws[j], dx = pass2 === 2 ? -wv * 0.22 : 0, dy = pass2 === 2 ? -wv * 0.18 : 0;
              if (pass2 === 0) { fx.strokeStyle = 'rgba(3,5,6,0.95)'; fx.lineWidth = wv * 1.25 + 2 * unit; }
              else if (pass2 === 1) { var sh2 = 22 + ((j * 7 + i * 13) % 16); fx.strokeStyle = 'rgb(' + sh2 + ',' + (sh2 + 3) + ',' + (sh2 + 6) + ')'; fx.lineWidth = wv; }
              else { if (wv < 3 * unit) continue; fx.strokeStyle = 'rgba(205,228,242,' + (0.34 * fa).toFixed(3) + ')'; fx.lineWidth = Math.max(1, wv * 0.16); }
              fx.beginPath(); fx.moveTo(p0[0] + dx, p0[1] + dy); fx.lineTo(p1[0] + dx, p1[1] + dy); fx.stroke();
            }
          }
          if (gg < 0.999 && rt.main) {                    // a cold green glow on the tip that is still growing
            var tp = rt.pts[ns]; fx.globalCompositeOperation = 'lighter';
            var tg = fx.createRadialGradient(tp[0], tp[1], 0, tp[0], tp[1], 34 * unit); tg.addColorStop(0, 'rgba(140,255,205,0.3)'); tg.addColorStop(1, 'rgba(110,240,180,0)');
            fx.fillStyle = tg; fx.fillRect(tp[0] - 34 * unit, tp[1] - 34 * unit, 68 * unit, 68 * unit); fx.globalCompositeOperation = 'source-over';
          }
        }
      }
      fx.restore();
      // snow, always moving, and vertical root-and-frost streaks during the drag
      fx.fillStyle = 'rgb(225,240,252)';
      for (i = 0; i < flakes.length; i++) {
        var fl = flakes[i]; fl.y += fl.v * dt * (1 + pull * 9); fl.x += Math.sin(t * 1.5 + fl.ph) * 8 * dt * unit; if (fl.y > Hd) { fl.y = -4; fl.x = rng() * Wd; }
        fx.globalAlpha = fl.a * 0.7 * Sx.fade * clamp(t / 0.5, 0, 1); fx.beginPath(); fx.arc(fl.x, fl.y, fl.s, 0, TAU); fx.fill();
      }
      fx.globalAlpha = 1;
      if (Sx.drag > 0.01) {
        var sa = Math.sin(Math.PI * clamp(Sx.drag, 0, 1)) * Sx.fade;
        for (i = 0; i < streaks.length; i++) {
          var st2 = streaks[i], yy = ((st2.y - Sx.drag * Hd * 2.2 * st2.v) % (Hd * 1.3) + Hd * 1.3) % (Hd * 1.3) - Hd * 0.15;
          var lg = fx.createLinearGradient(0, yy, 0, yy + st2.len);
          lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.5, st2.g ? 'rgba(140,255,205,' + (0.4 * sa).toFixed(3) + ')' : 'rgba(205,228,242,' + (0.42 * sa).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(0,0,0,0)');
          fx.fillStyle = lg; fx.fillRect(st2.x, yy, st2.w, st2.len);
        }
      }
      if (Sx.flash > 0.004) {                            // aurora flash as the gate gives way (capped: never a whiteout)
        var fl2 = fx.createRadialGradient(cx, cy * 0.8, 0, cx, cy * 0.8, Hd * 0.9);
        fl2.addColorStop(0, 'rgba(190,255,225,' + (0.5 * Sx.flash).toFixed(3) + ')'); fl2.addColorStop(0.5, 'rgba(110,240,180,' + (0.16 * Sx.flash).toFixed(3) + ')'); fl2.addColorStop(1, 'rgba(110,240,180,0)');
        fx.globalCompositeOperation = 'lighter'; fx.fillStyle = fl2; fx.fillRect(0, 0, Wd, Hd); fx.globalCompositeOperation = 'source-over';
      }
      if (Sx.dark > 0.003) {
        var vg = fx.createRadialGradient(cx, cy, Math.min(Wd, Hd) * 0.3, cx, cy, Math.hypot(cx, cy));
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,4,6,' + Sx.dark.toFixed(3) + ')'); fx.fillStyle = vg; fx.fillRect(0, 0, Wd, Hd);
      }
    }

    function build(tl) {
      tl.fromTo(Sx, { breath: 1 }, { breath: 1.02, duration: T_BURST, ease: 'sine.inOut' }, 0);
      tl.fromTo(Sx, { frost: 0 }, { frost: 1, duration: 1.0, ease: 'power1.out' }, 0.02);
      tl.fromTo(Sx, { dark: 0 }, { dark: 0.55, duration: 0.5, ease: 'power2.out' }, 0.02);
      tl.to(Sx, { dark: 0, duration: 0.9, ease: 'power1.inOut' }, 0.8);
      tl.fromTo(Sx, { crack: 0 }, { crack: 1, duration: T_BURST - T_CRACK, ease: 'power1.in' }, T_CRACK);
      tl.fromTo(Sx, { rupt: 0 }, { rupt: 1, duration: 1.05, ease: 'power3.out' }, T_BURST);
      tl.fromTo(Sx, { grow: 0 }, { grow: 1, duration: 1.35, ease: 'power2.out' }, T_BURST - 0.08);
      tl.fromTo(Sx, { flash: 0 }, { flash: 1, duration: 0.14, ease: 'power2.out' }, T_BURST);
      tl.to(Sx, { flash: 0, duration: 0.7, ease: 'power1.in' }, T_BURST + 0.14);
      tl.fromTo(Sx, { drag: 0 }, { drag: 1, duration: 1.3, ease: 'power2.inOut' }, T_DRAG);
      tl.to(Sx, { fade: 0, duration: DUR - T_FADE - 0.02, ease: 'power1.inOut' }, T_FADE);
      tl.call(function () { run.sfx('stone'); }, null, T_CRACK);
      tl.call(function () { run.impact(); run.sfx('thunder'); }, null, T_BURST);
      tl.call(function () { run.sfx('whoosh'); run.reveal(); }, null, T_DRAG);
    }
    return { dur: DUR, build: build, draw: draw, dispose: function () { roots.length = 0; cracks.length = 0; crystals.length = 0; plate.onload = null; } };
  });

  /* ============================================================ EGYPTIAN — the gate turns to sand and collapses away into the Sphinx at night (2D canvas; works from file://) */
  register('sand', function (run) {
    var Wd = run.W, Hd = run.H, mob = run.mobile, rng = rngFor(0x5a4d11), cx = Wd / 2, cy = Hd / 2, unit = clamp(Hd / 1080, 0.5, 1.4);
    var DUR = 3.7, T_COL = 0.16, T_POUR1 = 2.2, T_REV0 = 1.55, T_REV1 = 3.1, T_LAND = 2.9;
    var c2 = run.c2, fx = run.fx, dep = run.dep, land = run.land;
    var Sx = { tremble: 0, push: 0, rev: 0, land: 0, fade: 1, glow: 0 };
    var i, j;

    // ---------- plates: collapse (start) and reveal (end); lapis-night fallback until they load
    function loadPlate(a, b) { var o = { im: new Image(), ok: false }; o.im.onload = function () { o.ok = true; }; o.im.src = (Wd < Hd) ? b : a; return o; }
    var pCol = loadPlate('assets/desktop/opening-egypt-sand-collapse.webp', 'assets/mobile/opening-egypt-sand-collapse-mobile.webp');
    var pRev = loadPlate('assets/desktop/opening-egypt-sand-reveal.webp', 'assets/mobile/opening-egypt-sand-reveal-mobile.webp');
    function drawPlate(ctx, p, zoom, oy) {
      if (p.ok && p.im.naturalWidth) {
        var iw = p.im.naturalWidth, ih = p.im.naturalHeight, k = Math.max(Wd / iw, Hd / ih) * zoom, dw = iw * k, dh = ih * k;
        ctx.drawImage(p.im, (Wd - dw) / 2, (Hd - dh) / 2 + oy, dw, dh);
      } else {
        var g = ctx.createLinearGradient(0, 0, 0, Hd); g.addColorStop(0, '#0a1233'); g.addColorStop(0.7, '#1a2350'); g.addColorStop(1, '#4a3420');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd);
      }
    }

    // ---------- pre-rendered sprites: sand grains (3 tones x 3 sizes) and a torch-amber glow
    var SP = [], tones = ['255,180,90', '232,196,130', '255,214,150'], sz = [2.2, 3.6, 5.5];
    for (i = 0; i < 9; i++) {
      var sr = Math.max(1.5, sz[i % 3] * Math.min(unit, 1) * (mob ? 0.8 : 1)), cv = mkCanvas(Math.ceil(sr * 4), Math.ceil(sr * 4)), cg = cv.getContext('2d');
      var gr = cg.createRadialGradient(sr * 2, sr * 2, 0, sr * 2, sr * 2, sr * 2);
      gr.addColorStop(0, 'rgba(' + tones[(i / 3) | 0] + ',1)'); gr.addColorStop(0.5, 'rgba(' + tones[(i / 3) | 0] + ',0.9)'); gr.addColorStop(1, 'rgba(' + tones[(i / 3) | 0] + ',0)');
      cg.fillStyle = gr; cg.fillRect(0, 0, sr * 4, sr * 4); SP.push(cv);
    }
    var GL = mkCanvas(128, 128), gg = GL.getContext('2d'), glg = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
    glg.addColorStop(0, 'rgba(255,170,70,0.55)'); glg.addColorStop(0.4, 'rgba(255,140,50,0.18)'); glg.addColorStop(1, 'rgba(255,120,40,0)'); gg.fillStyle = glg; gg.fillRect(0, 0, 128, 128);

    // ---------- crumbling gate: vertical strips that slide down and away (staggered, noisy)
    var NSTR = mob ? 44 : 84, sw = Wd / NSTR, sDelay = new Float32Array(NSTR), sDur = new Float32Array(NSTR);
    for (i = 0; i < NSTR; i++) { sDelay[i] = clamp(fbm(i * (mob ? 0.11 : 0.06), 1.7, 3.1, 2) * 0.9 - 0.1 + (rng() - 0.5) * 0.07, 0, 0.5); sDur[i] = 1.0 + rng() * 0.2; }
    var sFall = new Float32Array(NSTR);

    // ---------- particle pool (typed arrays, no per-frame allocation)
    var NP = mob ? 450 : 900, px = new Float32Array(NP), py = new Float32Array(NP), pvx = new Float32Array(NP), pvy = new Float32Array(NP),
      pl = new Float32Array(NP), pmax = new Float32Array(NP), pg = new Float32Array(NP), pk = new Uint8Array(NP), pw = new Float32Array(NP), pph = new Float32Array(NP);
    var ptr = 0, acc = 0;
    function emit(x, y, vx, vy, life, kind, grav) {
      var n = NP, s = ptr;
      while (n-- > 0) { if (pl[s] <= 0) break; s = (s + 1) % NP; }
      if (pl[s] > 0) s = ptr;                        // pool full: recycle the oldest-ish slot
      ptr = (s + 1) % NP;
      px[s] = x; py[s] = y; pvx[s] = vx; pvy[s] = vy; pl[s] = life; pmax[s] = life; pg[s] = grav; pk[s] = kind; pw[s] = Math.random(); pph[s] = Math.random() * TAU;
    }
    var glowT = 0;

    function draw(t, dt) {
      var tr = Sx.tremble * unit;
      if (tr > 0.05 && !run.skipped) run.shake(Math.sin(t * 97) * tr * 2.2, Math.cos(t * 71) * tr * 1.4); else run.shake(0, 0);
      c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = 'source-over';
      c2.fillStyle = '#070b1a'; c2.fillRect(0, 0, Wd, Hd);
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, Wd, Hd); fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1;

      var push = Sx.push, rev = Sx.rev, lnd = Sx.land;
      // ----- layer 1: the collapse plate (crumbling arches, Sphinx showing through), slow push-in
      var allDown = t > T_COL + 1.9;
      if (lnd < 0.999) {
        drawPlate(c2, pCol, 1 + 0.05 * push, 0);
        // ----- the departing gate slides down in strips, fading as it turns to sand
        if (!allDown) {
          for (i = 0; i < NSTR; i++) {
            var u = clamp((t - T_COL - sDelay[i]) / sDur[i], 0, 1), f = Math.pow(u, 2.1) * Hd * 1.08; sFall[i] = f;
            if (u >= 1) continue;
            var x0 = Math.floor(i * sw), w1 = Math.ceil(sw) + 1, jit = u > 0 ? Math.sin(i * 12.9898 + t * 40) * 1.6 * unit * (1 - u) : 0;
            c2.globalAlpha = 1 - smooth(range(u, 0.35, 1));
            c2.drawImage(dep, x0, 0, w1, Hd, x0 + jit, f, w1, Hd);
          }
          c2.globalAlpha = 1;
        }
      }
      // ----- layer 2: the reveal plate crossfades in, pushing in; layer 3: the landing frame settles it
      if (rev > 0.002 && lnd < 0.999) { c2.globalAlpha = rev; drawPlate(c2, pRev, 1.1 - 0.05 * rev + 0.02 * (1 - lnd), 0); c2.globalAlpha = 1; }
      if (lnd > 0.002) { c2.globalAlpha = lnd; c2.drawImage(land, 0, 0); c2.globalAlpha = 1; }

      // ----- night: lapis vignette; torch amber glow pulsing at the flanks
      var fa = Sx.fade;
      var vg = fx.createRadialGradient(cx, cy, Math.min(Wd, Hd) * 0.35, cx, cy, Math.hypot(cx, cy));
      vg.addColorStop(0, 'rgba(8,12,34,0)'); vg.addColorStop(1, 'rgba(8,12,34,' + (0.42 * fa).toFixed(3) + ')'); fx.fillStyle = vg; fx.fillRect(0, 0, Wd, Hd);
      glowT += dt;
      var gl = Sx.glow * fa * (0.85 + 0.15 * Math.sin(glowT * 9)), gs = Hd * 0.7;
      if (gl > 0.01) {
        fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = gl * 0.55;
        fx.drawImage(GL, Wd * 0.12 - gs / 2, Hd * 0.58 - gs / 2, gs, gs); fx.drawImage(GL, Wd * 0.88 - gs / 2, Hd * 0.58 - gs / 2, gs, gs);
        fx.globalAlpha = 1; fx.globalCompositeOperation = 'source-over';
      }

      // ----- sand: a dense cascade pouring off the falling strips, then wind-blown grains
      if (dt > 0 && !run.skipped) {
        var pour = range(t, T_COL, T_COL + 0.3) * (1 - range(t, T_POUR1 - 0.5, T_POUR1 + 0.4)), wind = range(t, T_COL + 0.9, T_COL + 1.5) * (1 - range(t, T_LAND + 0.3, DUR));
        acc += dt * (pour * (mob ? 330 : 640) + wind * (mob ? 70 : 150));
        var nE = Math.min(40, acc | 0); acc -= nE;
        for (j = 0; j < nE; j++) {
          if (Math.random() * (pour * 4 + wind) < pour * 4 && pour > 0.02) {       // pour: from the leading edge of a strip that is falling
            var si = (Math.random() * NSTR) | 0, ey = sFall[si];
            if (ey > 0 && ey < Hd) emit(si * sw + Math.random() * sw, ey + Math.random() * 20 * unit, (Math.random() - 0.4) * 46 * unit, (120 + Math.random() * 380) * unit, 1.0 + Math.random() * 1.2, 0, (520 + Math.random() * 420) * unit);
            else emit(Math.random() * Wd, Math.random() * Hd * 0.3, (Math.random() - 0.4) * 60 * unit, (160 + Math.random() * 300) * unit, 0.9 + Math.random(), 0, 620 * unit);
          } else if (wind > 0.02) emit(-10, Hd * (0.25 + Math.random() * 0.7), (300 + Math.random() * 620) * unit, (Math.random() - 0.6) * 90 * unit, 1.4 + Math.random() * 1.6, 1, 0);
        }
      }
      for (i = 0; i < NP; i++) {
        var L = pl[i]; if (L <= 0) continue;
        L -= dt; pl[i] = L; if (L <= 0) continue;
        pvy[i] += pg[i] * dt; px[i] += pvx[i] * dt; py[i] += pvy[i] * dt;
        if (pk[i] === 1) { pvx[i] *= (1 - 0.15 * dt); py[i] += Math.sin(t * 2.6 + pph[i]) * 22 * dt * unit; }
        else px[i] += Math.sin(t * 3 + pph[i]) * 14 * dt * unit;
        var q = L / pmax[i], al = Math.min(1, q * 2.2) * Math.min(1, (pmax[i] - L) * 9) * fa * (pk[i] ? 0.8 : 0.95);
        if (px[i] > Wd + 20 || py[i] > Hd + 20) { pl[i] = 0; continue; }
        var spr = SP[((pw[i] * 3) | 0) * 3 + (pk[i] ? 0 : 1 + ((pw[i] * 7) | 0) % 2)] || SP[0], ss = spr.width * (0.7 + pw[i] * 0.6);
        fx.globalAlpha = al; fx.drawImage(spr, px[i] - ss / 2, py[i] - ss / 2, ss, ss);
      }
      fx.globalAlpha = 1;
    }

    function build(tl) {
      tl.fromTo(Sx, { tremble: 0 }, { tremble: 1, duration: 0.5, ease: 'power2.in' }, 0);
      tl.to(Sx, { tremble: 0, duration: 1.3, ease: 'power1.out' }, 0.5);
      tl.fromTo(Sx, { push: 0 }, { push: 1, duration: DUR, ease: 'sine.inOut' }, 0);
      tl.fromTo(Sx, { glow: 0 }, { glow: 1, duration: 0.9, ease: 'power1.out' }, 0.1);
      tl.fromTo(Sx, { rev: 0 }, { rev: 1, duration: T_REV1 - T_REV0, ease: 'power1.inOut' }, T_REV0);
      tl.fromTo(Sx, { land: 0 }, { land: 1, duration: DUR - T_LAND - 0.02, ease: 'power1.inOut' }, T_LAND);
      tl.to(Sx, { fade: 0, duration: DUR - T_LAND - 0.1, ease: 'power1.in' }, T_LAND);
      tl.call(function () { run.impact(); run.sfx('stone'); }, null, T_COL);
      tl.call(function () { run.sfx('whoosh'); run.reveal(); }, null, T_REV0);
    }
    return { dur: DUR, build: build, draw: draw, dispose: function () { pCol.im.onload = null; pRev.im.onload = null; } };
  });

  /* ============================================================ reduced motion: a short crossfade, nothing else */
  reg.__fade = function (run) {
    var Wd = run.W, Hd = run.H, Sx = { a: 0 }, DUR = 0.45;
    run.impact();
    function draw() {
      var c = run.c2; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.drawImage(run.dep, 0, 0);
      if (Sx.a > 0) { c.globalAlpha = Sx.a; c.drawImage(run.land, 0, 0); c.globalAlpha = 1; }
    }
    return { dur: DUR, draw: draw, build: function (tl) { tl.fromTo(Sx, { a: 0 }, { a: 1, duration: DUR, ease: 'power1.inOut' }, 0); run.reveal(); }, dispose: function () {} };
  };

  /* ------------------------------------------------------------ export */
  W.ISM_OPENINGS = { register: register, has: has, play: play, skip: skip, active: active, state: state, _run: function () { return cur; } };
})();
